import type { QualysApiClient } from '../client/qualys-api.js';
import { formatSection, formatTable, formatError } from '../utils/formatter.js';

export interface ReportsParams {
  action: 'list' | 'generate' | 'download' | 'status';
  reportId?: string;
  reportType?: string;
  format?: 'pdf' | 'csv' | 'xml';
}

interface ReportListXmlResponse {
  REPORT_LIST_OUTPUT?: {
    RESPONSE?: {
      REPORT_LIST?: {
        REPORT?: Array<{
          ID?: string;
          TITLE?: string;
          TYPE?: string;
          STATUS?: { STATE?: string };
          LAUNCH_DATETIME?: string;
          OUTPUT_FORMAT?: string;
          SIZE?: string;
        }>;
      };
    };
  };
}

export async function reports(client: QualysApiClient, params: ReportsParams): Promise<string> {
  const { action, reportId, reportType, format } = params;
  const sections: string[] = [];
  const errors: string[] = [];

  sections.push('# Reports\n');

  try {
    switch (action) {
      case 'list': {
        const data = await client.postForm<ReportListXmlResponse>(
          '/api/2.0/fo/report/',
          { action: 'list' },
          { cacheKey: 'reports:list' }
        );
        const reports = data?.REPORT_LIST_OUTPUT?.RESPONSE?.REPORT_LIST?.REPORT ?? [];
        if (reports.length === 0) {
          sections.push('_No reports found._\n');
        } else {
          const rows = reports
            .slice(0, 20)
            .map((r) => [
              r.ID ?? '-',
              r.TITLE ?? '-',
              r.TYPE ?? '-',
              r.STATUS?.STATE ?? '-',
              r.OUTPUT_FORMAT ?? '-',
              r.LAUNCH_DATETIME ?? '-',
            ]);
          sections.push(
            formatSection(
              'Available Reports',
              formatTable(['ID', 'Title', 'Type', 'Status', 'Format', 'Created'], rows)
            )
          );
        }
        break;
      }
      case 'generate': {
        if (!reportType) {
          sections.push('⚠️ `reportType` is required for report generation.\n');
          break;
        }
        const body: Record<string, string | number | boolean | undefined> = {
          action: 'launch',
          report_type: reportType,
          output_format: format ?? 'pdf',
        };
        await client.postForm('/api/2.0/fo/report/', body);
        sections.push(
          `✅ Report generation initiated (type: ${reportType}, format: ${format ?? 'pdf'})\n`
        );
        break;
      }
      case 'status': {
        if (!reportId) {
          sections.push('⚠️ `reportId` is required for status check.\n');
          break;
        }
        const data = await client.postForm<ReportListXmlResponse>(
          '/api/2.0/fo/report/',
          { action: 'list', id: reportId },
          { cacheKey: `reports:status:${reportId}`, cacheTtl: 30_000 }
        );
        const report = data?.REPORT_LIST_OUTPUT?.RESPONSE?.REPORT_LIST?.REPORT?.[0];
        if (report) {
          sections.push(
            formatSection(
              'Report Status',
              `- **ID**: ${report.ID}\n- **Title**: ${report.TITLE}\n` +
                `- **Status**: ${report.STATUS?.STATE}\n- **Size**: ${report.SIZE ?? 'N/A'}\n`
            )
          );
        } else {
          sections.push(`_Report ${reportId} not found._\n`);
        }
        break;
      }
      case 'download': {
        if (!reportId) {
          sections.push('⚠️ `reportId` is required for download.\n');
          break;
        }
        sections.push(
          `📥 To download report ${reportId}, use the Qualys UI or API directly:\n` +
            `\`POST /api/2.0/fo/report/?action=fetch&id=${reportId}\`\n`
        );
        break;
      }
    }
  } catch (e) {
    errors.push(formatError('Reports', e));
  }

  if (errors.length > 0) {
    sections.push(formatSection('Warnings', errors.join('\n')));
  }

  return sections.join('\n');
}
