import { describe, it, expect, vi } from 'vitest';
import { securityOverview } from '../../src/workflows/security-overview.js';
import type { QualysApiClient } from '../../src/client/qualys-api.js';
import { TtlCache } from '../../src/utils/cache.js';

function mockClient(): QualysApiClient {
  return {
    cache: new TtlCache(60000),
    request: vi.fn().mockResolvedValue({}),
    requestJson: vi.fn().mockResolvedValue({
      data: [],
      ServiceResponse: { data: [], count: 0 },
    }),
    postForm: vi.fn().mockResolvedValue({
      HOST_LIST_VM_DETECTION_OUTPUT: {
        RESPONSE: { HOST_LIST: { HOST: [] } },
      },
    }),
  } as unknown as QualysApiClient;
}

describe('security-overview workflow', () => {
  it('generates quick overview', async () => {
    const client = mockClient();
    const result = await securityOverview(client, { period: 'today', quick: true });
    expect(result).toContain('Security Overview');
    expect(result).toContain('TODAY');
  });

  it('generates full overview', async () => {
    const client = mockClient();
    const result = await securityOverview(client, { period: 'week', quick: false });
    expect(result).toContain('Security Overview');
    expect(result).toContain('WEEK');
  });

  it('generates monthly overview', async () => {
    const client = mockClient();
    const result = await securityOverview(client, { period: 'month', quick: false });
    expect(result).toContain('MONTH');
  });
});
