import { describe, it, expect, vi } from 'vitest';
import { reports } from '../../src/workflows/reports.js';
import type { QualysApiClient } from '../../src/client/qualys-api.js';
import { TtlCache } from '../../src/utils/cache.js';

function mockClient(reportList = []): QualysApiClient {
  return {
    cache: new TtlCache(60000),
    request: vi.fn().mockResolvedValue({}),
    requestJson: vi.fn().mockResolvedValue({}),
    postForm: vi.fn().mockResolvedValue({
      REPORT_LIST_OUTPUT: {
        RESPONSE: {
          REPORT_LIST: {
            REPORT: reportList,
          },
        },
      },
    }),
  } as unknown as QualysApiClient;
}

describe('reports workflow', () => {
  it('lists reports', async () => {
    const client = mockClient([
      {
        ID: '123',
        TITLE: 'Weekly Scan',
        TYPE: 'Scan',
        STATUS: { STATE: 'Finished' },
        OUTPUT_FORMAT: 'PDF',
        LAUNCH_DATETIME: '2024-01-15',
      },
    ]);
    const result = await reports(client, { action: 'list' });
    expect(result).toContain('Reports');
    expect(result).toContain('Weekly Scan');
  });

  it('handles empty report list', async () => {
    const client = mockClient([]);
    const result = await reports(client, { action: 'list' });
    expect(result).toContain('No reports found');
  });

  it('requires reportType for generate', async () => {
    const client = mockClient();
    const result = await reports(client, { action: 'generate' });
    expect(result).toContain('reportType');
  });

  it('generates a report', async () => {
    const client = mockClient();
    const result = await reports(client, {
      action: 'generate',
      reportType: 'Scan',
      format: 'pdf',
    });
    expect(result).toContain('initiated');
  });

  it('checks report status', async () => {
    const client = mockClient([{ ID: '456', TITLE: 'Test', STATUS: { STATE: 'Running' } }]);
    const result = await reports(client, { action: 'status', reportId: '456' });
    expect(result).toContain('Report Status');
  });

  it('handles download action', async () => {
    const client = mockClient();
    const result = await reports(client, { action: 'download', reportId: '789' });
    expect(result).toContain('789');
  });

  it('requires reportId for status', async () => {
    const client = mockClient();
    const result = await reports(client, { action: 'status' });
    expect(result).toContain('reportId');
  });

  it('requires reportId for download', async () => {
    const client = mockClient();
    const result = await reports(client, { action: 'download' });
    expect(result).toContain('reportId');
  });
});
