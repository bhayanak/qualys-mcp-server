import { describe, it, expect, vi } from 'vitest';
import { investigate } from '../../src/workflows/investigate.js';
import type { QualysApiClient } from '../../src/client/qualys-api.js';
import { TtlCache } from '../../src/utils/cache.js';

function mockClient(overrides: Record<string, unknown> = {}): QualysApiClient {
  return {
    cache: new TtlCache(60000),
    request: vi.fn().mockResolvedValue({}),
    requestJson: vi.fn().mockResolvedValue({ data: [] }),
    postForm: vi.fn().mockResolvedValue({
      KNOWLEDGE_BASE_VULN_LIST_OUTPUT: {
        RESPONSE: {
          VULN_LIST: {
            VULN: [
              {
                QID: 12345,
                TITLE: 'Test Vuln',
                SEVERITY_LEVEL: 5,
                CVE_LIST: { CVE: [{ ID: 'CVE-2024-1234' }] },
                SOLUTION: 'Apply patch',
                PUBLISHED_DATETIME: '2024-01-01',
                CATEGORY: 'General',
                PATCHABLE: 1,
              },
            ],
          },
        },
      },
    }),
    ...overrides,
  } as unknown as QualysApiClient;
}

describe('investigate workflow', () => {
  it('investigates a CVE', async () => {
    const client = mockClient();
    const result = await investigate(client, {
      target: 'CVE-2024-1234',
      depth: 'quick',
      scope: 'vulns',
    });
    expect(result).toContain('Investigation');
    expect(result).toContain('CVE-2024-1234');
  });

  it('investigates an IP', async () => {
    const client = mockClient();
    const result = await investigate(client, {
      target: '10.0.0.1',
      depth: 'quick',
      scope: 'assets',
    });
    expect(result).toContain('Investigation');
    expect(result).toContain('10.0.0.1');
  });

  it('investigates free text', async () => {
    const client = mockClient();
    const result = await investigate(client, {
      target: 'Log4Shell',
      depth: 'standard',
      scope: 'all',
    });
    expect(result).toContain('Investigation');
    expect(result).toContain('Log4Shell');
  });

  it('handles empty results gracefully', async () => {
    const client = mockClient({
      postForm: vi.fn().mockResolvedValue({}),
      requestJson: vi.fn().mockResolvedValue({ data: [] }),
    });
    const result = await investigate(client, {
      target: 'nonexistent',
      depth: 'quick',
      scope: 'vulns',
    });
    expect(result).toContain('No results found');
  });

  it('handles API errors gracefully', async () => {
    const client = mockClient({
      postForm: vi.fn().mockRejectedValue(new Error('API timeout')),
      requestJson: vi.fn().mockRejectedValue(new Error('API timeout')),
    });
    const result = await investigate(client, {
      target: 'CVE-2024-9999',
      depth: 'quick',
      scope: 'all',
    });
    expect(result).toContain('Warnings');
  });
});
