import type { QualysApiClient } from '../client/qualys-api.js';
import * as vmdr from '../aggregators/vmdr.js';
import * as cdr from '../aggregators/cdr.js';
import * as was from '../aggregators/was.js';
import * as certview from '../aggregators/certview.js';
import * as csam from '../aggregators/csam.js';
import {
  formatSection,
  formatTable,
  formatSeverityBadge,
  formatError,
} from '../utils/formatter.js';

export interface AssessRiskParams {
  scope: 'all' | 'cloud' | 'containers' | 'web' | 'certs' | 'assets';
  tag?: string;
  assetGroup?: string;
  provider?: 'aws' | 'azure' | 'gcp';
  assetId?: string;
}

export async function assessRisk(
  client: QualysApiClient,
  params: AssessRiskParams
): Promise<string> {
  const { scope, tag, provider, assetId } = params;
  const sections: string[] = [];
  const errors: string[] = [];

  sections.push('# Risk Assessment\n');

  const tasks: Array<Promise<void>> = [];

  if (scope === 'all' || scope === 'assets') {
    tasks.push(
      (async () => {
        try {
          if (assetId) {
            const assets = await csam.searchAssets(client, { ip: assetId });
            if (assets.length > 0) {
              const a = assets[0];
              sections.push(
                formatSection(
                  'Asset Detail',
                  `- **IP**: ${a.ip}\n- **Hostname**: ${a.hostname}\n- **OS**: ${a.os}\n` +
                    `- **Vulnerabilities**: ${a.vulnCount}\n- **Tags**: ${a.tags.join(', ') || 'None'}\n` +
                    `- **Last Scan**: ${a.lastScan}\n`
                )
              );
            }
          }
          const summary = await vmdr.getVulnSummary(client);
          const sevRows = Object.entries(summary.bySeverity)
            .sort(([a], [b]) => Number(b) - Number(a))
            .map(([sev, count]) => [formatSeverityBadge(Number(sev)), String(count)]);
          sections.push(
            formatSection(
              'Vulnerability Risk',
              `- **Affected Hosts**: ${summary.totalHosts}\n- **Total Detections**: ${summary.totalDetections}\n\n` +
                formatTable(['Severity', 'Count'], sevRows)
            )
          );
        } catch (e) {
          errors.push(formatError('VMDR', e));
        }
      })()
    );
  }

  if (scope === 'all' || scope === 'cloud') {
    tasks.push(
      (async () => {
        try {
          const summary = await cdr.getCloudSummary(client);
          const providerRows = Object.entries(summary.byProvider).map(([p, c]) => [p, String(c)]);
          sections.push(
            formatSection(
              'Cloud Risk',
              `- **Total Controls**: ${summary.totalControls}\n` +
                `- **Passing**: ${summary.passing} | **Failing**: ${summary.failing}\n\n` +
                formatTable(['Provider', 'Findings'], providerRows)
            )
          );
          if (provider) {
            const findings = await cdr.getCloudPosture(client, { provider, limit: 20 });
            if (findings.length > 0) {
              const rows = findings
                .filter((f) => f.status !== 'PASS')
                .slice(0, 10)
                .map((f) => [
                  f.controlName,
                  formatSeverityBadge(f.severity),
                  f.resourceType,
                  f.region,
                ]);
              sections.push(
                formatSection(
                  `${provider.toUpperCase()} Findings`,
                  formatTable(['Control', 'Severity', 'Resource', 'Region'], rows)
                )
              );
            }
          }
        } catch (e) {
          errors.push(formatError('CDR', e));
        }
      })()
    );
  }

  if (scope === 'all' || scope === 'web') {
    tasks.push(
      (async () => {
        try {
          const apps = await was.listWebApps(client, 20);
          if (apps.length > 0) {
            const rows = apps
              .slice(0, 10)
              .map((a) => [
                a.name,
                a.url,
                String(a.riskScore),
                `C:${a.vulnCount.critical} H:${a.vulnCount.high} M:${a.vulnCount.medium}`,
              ]);
            sections.push(
              formatSection(
                'Web Application Risk',
                formatTable(['App', 'URL', 'Risk', 'Vulns (C/H/M)'], rows)
              )
            );
          }
        } catch (e) {
          errors.push(formatError('WAS', e));
        }
      })()
    );
  }

  if (scope === 'all' || scope === 'certs') {
    tasks.push(
      (async () => {
        try {
          const summary = await certview.getCertSummary(client);
          const gradeRows = Object.entries(summary.byGrade).map(([g, c]) => [g, String(c)]);
          sections.push(
            formatSection(
              'Certificate Risk',
              `- **Total Certificates**: ${summary.total}\n` +
                `- **Expired**: ${summary.expired}\n` +
                `- **Expiring < 30d**: ${summary.expiring30d}\n` +
                `- **Expiring < 90d**: ${summary.expiring90d}\n\n` +
                formatTable(['Grade', 'Count'], gradeRows)
            )
          );
        } catch (e) {
          errors.push(formatError('CertView', e));
        }
      })()
    );
  }

  if (tag) {
    tasks.push(
      csam
        .searchAssets(client, { tag })
        .then((assets) => {
          if (assets.length > 0) {
            sections.push(
              formatSection(
                `Assets Tagged "${tag}"`,
                `Found ${assets.length} asset(s) with this tag.\n`
              )
            );
          }
        })
        .catch((e: unknown) => {
          errors.push(formatError('CSAM', e));
        })
    );
  }

  await Promise.allSettled(tasks);

  if (errors.length > 0) {
    sections.push(formatSection('Warnings', errors.join('\n')));
  }

  return sections.join('\n');
}
