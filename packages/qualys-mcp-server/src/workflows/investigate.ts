import type { QualysApiClient } from '../client/qualys-api.js';
import * as kb from '../aggregators/kb.js';
import * as vmdr from '../aggregators/vmdr.js';
import * as etm from '../aggregators/etm.js';
import * as csam from '../aggregators/csam.js';
import * as edr from '../aggregators/edr.js';
import * as fim from '../aggregators/fim.js';
import {
  formatSection,
  formatTable,
  formatSeverityBadge,
  formatError,
} from '../utils/formatter.js';

export interface InvestigateParams {
  target: string;
  depth: 'quick' | 'standard' | 'deep';
  scope: 'all' | 'vulns' | 'threats' | 'assets' | 'edr' | 'fim';
}

export async function investigate(
  client: QualysApiClient,
  params: InvestigateParams
): Promise<string> {
  const { target, depth, scope } = params;
  const sections: string[] = [];
  const errors: string[] = [];

  const isCve = /^CVE-\d{4}-\d+$/i.test(target);
  const isIp = /^\d{1,3}\.\d{1,3}\.\d{1,3}\.\d{1,3}$/.test(target);

  sections.push(`# Investigation: ${target}\n`);

  const tasks: Array<Promise<void>> = [];

  if (scope === 'all' || scope === 'vulns') {
    if (isCve) {
      tasks.push(
        kb
          .lookupByCve(client, target)
          .then((vulns) => {
            if (vulns.length > 0) {
              const rows = vulns.map((v) => [
                String(v.qid),
                v.title,
                formatSeverityBadge(v.severity),
                v.patchable ? '✅' : '❌',
                v.cveList.join(', '),
              ]);
              sections.push(
                formatSection(
                  'Knowledge Base',
                  formatTable(['QID', 'Title', 'Severity', 'Patchable', 'CVEs'], rows)
                )
              );
              if (depth !== 'quick' && vulns[0].solution) {
                sections.push(formatSection('Solution', vulns[0].solution));
              }
            }
          })
          .catch((e: unknown) => {
            errors.push(formatError('KB', e));
          })
      );
    } else {
      tasks.push(
        kb
          .searchKb(client, target, depth === 'quick' ? 5 : 10)
          .then((vulns) => {
            if (vulns.length > 0) {
              const rows = vulns.map((v) => [
                String(v.qid),
                v.title,
                formatSeverityBadge(v.severity),
                v.cveList.slice(0, 3).join(', ') || '-',
              ]);
              sections.push(
                formatSection(
                  'KB Search Results',
                  formatTable(['QID', 'Title', 'Severity', 'CVEs'], rows)
                )
              );
            }
          })
          .catch((e: unknown) => {
            errors.push(formatError('KB', e));
          })
      );
    }
  }

  if (scope === 'all' || scope === 'vulns') {
    const vmdrTask = async () => {
      try {
        const filters: Record<string, string | number | boolean | undefined> = {};
        if (isIp) filters.ips = target;
        if (isCve) {
          const vulns = await kb.lookupByCve(client, target);
          if (vulns.length > 0) filters.qids = vulns.map((v) => v.qid).join(',');
        }
        if (Object.keys(filters).length > 0) {
          const detections = await vmdr.getDetectionsByHost(client, {
            ...filters,
            limit: depth === 'deep' ? 100 : 20,
          });
          if (detections.length > 0) {
            const rows = detections
              .slice(0, 20)
              .map((d) => [
                d.ip,
                d.hostname || '-',
                String(d.qid),
                formatSeverityBadge(d.severity),
                d.status,
              ]);
            sections.push(
              formatSection(
                'Vulnerability Detections',
                `Found ${detections.length} detection(s)\n\n` +
                  formatTable(['IP', 'Host', 'QID', 'Severity', 'Status'], rows)
              )
            );
          }
        }
      } catch (e) {
        errors.push(formatError('VMDR', e));
      }
    };
    tasks.push(vmdrTask());
  }

  if (scope === 'all' || scope === 'threats') {
    tasks.push(
      etm
        .getThreatFeed(client, {
          cve: isCve ? target : undefined,
          query: !isCve ? target : undefined,
        })
        .then((threats) => {
          if (threats.length > 0) {
            const rows = threats
              .slice(0, 10)
              .map((t) => [
                t.title,
                formatSeverityBadge(t.severity),
                t.cves.slice(0, 3).join(', ') || '-',
                t.lastSeen || '-',
              ]);
            sections.push(
              formatSection(
                'Threat Intelligence',
                formatTable(['Threat', 'Severity', 'CVEs', 'Last Seen'], rows)
              )
            );
          }
        })
        .catch((e: unknown) => {
          errors.push(formatError('ETM', e));
        })
    );
  }

  if (scope === 'all' || scope === 'assets') {
    tasks.push(
      csam
        .searchAssets(client, {
          ip: isIp ? target : undefined,
          hostname: !isIp && !isCve ? target : undefined,
        })
        .then((assets) => {
          if (assets.length > 0) {
            const rows = assets
              .slice(0, 10)
              .map((a) => [
                a.ip,
                a.hostname || '-',
                a.os || '-',
                String(a.vulnCount),
                a.tags.slice(0, 3).join(', ') || '-',
              ]);
            sections.push(
              formatSection('Assets', formatTable(['IP', 'Hostname', 'OS', 'Vulns', 'Tags'], rows))
            );
          }
        })
        .catch((e: unknown) => {
          errors.push(formatError('CSAM', e));
        })
    );
  }

  if ((scope === 'all' || scope === 'edr') && depth !== 'quick') {
    tasks.push(
      edr
        .getEvents(client, { hostname: !isIp && !isCve ? target : undefined, limit: 10 })
        .then((events) => {
          if (events.length > 0) {
            const rows = events.map((e) => [
              e.hostname,
              e.eventType,
              formatSeverityBadge(e.severity),
              e.mitreTactic || '-',
              e.dateTime,
            ]);
            sections.push(
              formatSection(
                'EDR Events',
                formatTable(['Host', 'Type', 'Severity', 'MITRE', 'Time'], rows)
              )
            );
          }
        })
        .catch((e: unknown) => {
          errors.push(formatError('EDR', e));
        })
    );
  }

  if ((scope === 'all' || scope === 'fim') && depth !== 'quick') {
    tasks.push(
      fim
        .getEvents(client, { hostname: !isIp && !isCve ? target : undefined, limit: 10 })
        .then((events) => {
          if (events.length > 0) {
            const rows = events.map((e) => [
              e.hostname,
              e.filePath,
              e.action,
              e.user || '-',
              e.dateTime,
            ]);
            sections.push(
              formatSection(
                'FIM Events',
                formatTable(['Host', 'File', 'Action', 'User', 'Time'], rows)
              )
            );
          }
        })
        .catch((e: unknown) => {
          errors.push(formatError('FIM', e));
        })
    );
  }

  await Promise.allSettled(tasks);

  if (errors.length > 0) {
    sections.push(formatSection('Warnings', errors.join('\n')));
  }

  if (sections.length <= 1) {
    sections.push('_No results found for the given target and scope._\n');
  }

  return sections.join('\n');
}
