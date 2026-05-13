import type { QualysApiClient } from '../client/qualys-api.js';
import * as vmdr from '../aggregators/vmdr.js';
import * as csam from '../aggregators/csam.js';
import * as certview from '../aggregators/certview.js';
import * as cdr from '../aggregators/cdr.js';
import {
  formatSection,
  formatTable,
  formatSeverityBadge,
  formatError,
} from '../utils/formatter.js';

export interface SecurityOverviewParams {
  period: 'today' | 'week' | 'month';
  quick: boolean;
}

export async function securityOverview(
  client: QualysApiClient,
  params: SecurityOverviewParams
): Promise<string> {
  const { quick } = params;
  const sections: string[] = [];
  const errors: string[] = [];

  sections.push(`# Security Overview — ${params.period.toUpperCase()}\n`);

  const tasks: Array<Promise<void>> = [];

  tasks.push(
    (async () => {
      try {
        const summary = await vmdr.getVulnSummary(client);
        const sevRows = Object.entries(summary.bySeverity)
          .sort(([a], [b]) => Number(b) - Number(a))
          .map(([sev, count]) => [formatSeverityBadge(Number(sev)), String(count)]);
        sections.push(
          formatSection(
            'Vulnerability Summary',
            `- **Affected Hosts**: ${summary.totalHosts}\n` +
              `- **Active Detections**: ${summary.totalDetections}\n\n` +
              formatTable(['Severity', 'Count'], sevRows)
          )
        );
      } catch (e) {
        errors.push(formatError('VMDR', e));
      }
    })()
  );

  tasks.push(
    (async () => {
      try {
        const summary = await csam.getAssetSummary(client);
        sections.push(
          formatSection(
            'Asset Inventory',
            `- **Total Assets**: ${summary.totalAssets}\n` +
              `- **OS Distribution**: ${Object.entries(summary.byOs)
                .slice(0, 5)
                .map(([os, c]) => `${os} (${c})`)
                .join(', ')}\n` +
              (Object.keys(summary.byCloud).length > 0
                ? `- **Cloud**: ${Object.entries(summary.byCloud)
                    .map(([p, c]) => `${p} (${c})`)
                    .join(', ')}\n`
                : '')
          )
        );
      } catch (e) {
        errors.push(formatError('CSAM', e));
      }
    })()
  );

  if (!quick) {
    tasks.push(
      (async () => {
        try {
          const certSummary = await certview.getCertSummary(client);
          sections.push(
            formatSection(
              'Certificate Health',
              `- **Total**: ${certSummary.total}\n` +
                `- **Expired**: ${certSummary.expired}\n` +
                `- **Expiring < 30d**: ${certSummary.expiring30d}\n`
            )
          );
        } catch (e) {
          errors.push(formatError('CertView', e));
        }
      })()
    );

    tasks.push(
      (async () => {
        try {
          const cloudSummary = await cdr.getCloudSummary(client);
          sections.push(
            formatSection(
              'Cloud Posture',
              `- **Controls Evaluated**: ${cloudSummary.totalControls}\n` +
                `- **Passing**: ${cloudSummary.passing} | **Failing**: ${cloudSummary.failing}\n`
            )
          );
        } catch (e) {
          errors.push(formatError('CDR', e));
        }
      })()
    );
  }

  await Promise.allSettled(tasks);

  if (errors.length > 0) {
    sections.push(formatSection('Warnings', errors.join('\n')));
  }

  return sections.join('\n');
}
