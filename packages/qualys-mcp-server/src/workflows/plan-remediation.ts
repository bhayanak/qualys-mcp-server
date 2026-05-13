import type { QualysApiClient } from '../client/qualys-api.js';
import * as vmdr from '../aggregators/vmdr.js';
import * as kb from '../aggregators/kb.js';
import * as pm from '../aggregators/pm.js';
import {
  formatSection,
  formatTable,
  formatSeverityBadge,
  formatError,
} from '../utils/formatter.js';

export interface PlanRemediationParams {
  scope: 'all' | 'patches' | 'mitigations' | 'program';
  severity?: 'critical' | 'high' | 'moderate';
  cves?: string[];
  qids?: number[];
}

export async function planRemediation(
  client: QualysApiClient,
  params: PlanRemediationParams
): Promise<string> {
  const { scope, severity, cves, qids } = params;
  const sections: string[] = [];
  const errors: string[] = [];

  sections.push('# Remediation Plan\n');

  const sevMap = { critical: '5', high: '4', moderate: '3' };
  const sevFilter = severity ? sevMap[severity] : '4,5';

  if (scope === 'all' || scope === 'patches') {
    try {
      const resolvedQids: number[] = [...(qids ?? [])];

      if (cves && cves.length > 0) {
        for (const cve of cves.slice(0, 10)) {
          const vulns = await kb.lookupByCve(client, cve);
          resolvedQids.push(...vulns.map((v) => v.qid));
        }
      }

      if (resolvedQids.length > 0) {
        const patches = await pm.getPatchAvailability(client, resolvedQids);
        if (patches.length > 0) {
          const rows = patches.map((p) => [
            String(p.qid),
            p.cve || '-',
            p.patchAvailable ? '✅' : '❌',
            p.patchName || '-',
            p.vendor || '-',
            p.superseded ? '⚠️ Yes' : 'No',
          ]);
          sections.push(
            formatSection(
              'Patch Availability',
              formatTable(['QID', 'CVE', 'Patch', 'Name', 'Vendor', 'Superseded'], rows)
            )
          );
        }
      }

      const detections = await vmdr.getDetectionsByHost(client, {
        severities: sevFilter,
        limit: 50,
      });
      if (detections.length > 0) {
        const grouped = new Map<number, { count: number; severity: number; ips: Set<string> }>();
        for (const d of detections) {
          const existing = grouped.get(d.qid);
          if (existing) {
            existing.count++;
            existing.ips.add(d.ip);
          } else {
            grouped.set(d.qid, { count: 1, severity: d.severity, ips: new Set([d.ip]) });
          }
        }

        const sorted = [...grouped.entries()].sort(
          ([, a], [, b]) => b.severity - a.severity || b.count - a.count
        );
        const rows = sorted
          .slice(0, 15)
          .map(([qid, info]) => [
            String(qid),
            formatSeverityBadge(info.severity),
            String(info.count),
            String(info.ips.size),
          ]);
        sections.push(
          formatSection(
            'Top Vulnerabilities to Remediate',
            formatTable(['QID', 'Severity', 'Detections', 'Hosts'], rows)
          )
        );
      }
    } catch (e) {
      errors.push(formatError('Patches', e));
    }
  }

  if (scope === 'all' || scope === 'program') {
    try {
      const jobs = await pm.listPatchJobs(client, { limit: 10 });
      if (jobs.length > 0) {
        const rows = jobs.map((j) => [
          j.title,
          j.status,
          j.priority,
          `${j.patchedAssets}/${j.totalAssets}`,
          j.failedAssets > 0 ? `⚠️ ${j.failedAssets}` : '0',
        ]);
        sections.push(
          formatSection(
            'Patch Deployment Status',
            formatTable(['Job', 'Status', 'Priority', 'Patched/Total', 'Failed'], rows)
          )
        );
      }
    } catch (e) {
      errors.push(formatError('PM', e));
    }
  }

  if (scope === 'all' || scope === 'mitigations') {
    sections.push(
      formatSection(
        'Mitigation Recommendations',
        '- Prioritize vulnerabilities with active threat intelligence\n' +
          '- Apply vendor patches for patchable QIDs first\n' +
          '- Use compensating controls for non-patchable findings\n' +
          '- Schedule patch deployment windows for critical assets\n'
      )
    );
  }

  if (errors.length > 0) {
    sections.push(formatSection('Warnings', errors.join('\n')));
  }

  return sections.join('\n');
}
