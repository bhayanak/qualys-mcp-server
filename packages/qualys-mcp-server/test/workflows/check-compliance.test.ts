import { describe, it, expect, vi } from 'vitest';
import { checkCompliance } from '../../src/workflows/check-compliance.js';
import type { QualysApiClient } from '../../src/client/qualys-api.js';
import { TtlCache } from '../../src/utils/cache.js';

function mockClient(postures = []): QualysApiClient {
  return {
    cache: new TtlCache(60000),
    request: vi.fn().mockResolvedValue({}),
    requestJson: vi.fn().mockResolvedValue({ data: postures }),
    postForm: vi.fn().mockResolvedValue({}),
  } as unknown as QualysApiClient;
}

describe('check-compliance workflow', () => {
  it('returns compliance report', async () => {
    const client = mockClient([
      {
        policyId: 1,
        policyName: 'CIS Linux',
        framework: 'CIS',
        totalControls: 100,
        passed: 90,
        failed: 10,
        error: 0,
        lastEvaluated: '2024-01-15',
      },
    ]);
    const result = await checkCompliance(client, {
      framework: 'CIS',
      includeExceptions: false,
    });
    expect(result).toContain('Compliance Report');
    expect(result).toContain('CIS');
  });

  it('handles no policies found', async () => {
    const client = mockClient([]);
    const result = await checkCompliance(client, {
      includeExceptions: false,
    });
    expect(result).toContain('No compliance policies');
  });

  it('includes exceptions when requested', async () => {
    const client = mockClient([
      {
        policyId: 1,
        policyName: 'PCI DSS',
        framework: 'PCI',
        totalControls: 50,
        passed: 45,
        failed: 5,
        error: 0,
      },
    ]);
    const result = await checkCompliance(client, {
      framework: 'PCI',
      includeExceptions: true,
    });
    expect(result).toContain('Exception');
  });
});
