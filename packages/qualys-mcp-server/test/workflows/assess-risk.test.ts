import { describe, it, expect, vi } from 'vitest';
import { assessRisk } from '../../src/workflows/assess-risk.js';
import type { QualysApiClient } from '../../src/client/qualys-api.js';
import { TtlCache } from '../../src/utils/cache.js';

function mockClient(): QualysApiClient {
  return {
    cache: new TtlCache(60000),
    request: vi.fn().mockResolvedValue({}),
    requestJson: vi.fn().mockResolvedValue({ data: [], ServiceResponse: { data: [], count: 0 } }),
    postForm: vi.fn().mockResolvedValue({
      HOST_LIST_VM_DETECTION_OUTPUT: {
        RESPONSE: {
          HOST_LIST: { HOST: [] },
        },
      },
    }),
  } as unknown as QualysApiClient;
}

describe('assess-risk workflow', () => {
  it('generates risk assessment for all scopes', async () => {
    const client = mockClient();
    const result = await assessRisk(client, { scope: 'all' });
    expect(result).toContain('Risk Assessment');
  });

  it('generates cloud-focused risk assessment', async () => {
    const client = mockClient();
    const result = await assessRisk(client, { scope: 'cloud', provider: 'aws' });
    expect(result).toContain('Risk Assessment');
  });

  it('generates web risk assessment', async () => {
    const client = mockClient();
    const result = await assessRisk(client, { scope: 'web' });
    expect(result).toContain('Risk Assessment');
  });

  it('generates cert risk assessment', async () => {
    const client = mockClient();
    const result = await assessRisk(client, { scope: 'certs' });
    expect(result).toContain('Risk Assessment');
  });

  it('handles tag filter', async () => {
    const client = mockClient();
    const result = await assessRisk(client, { scope: 'assets', tag: 'Production' });
    expect(result).toContain('Risk Assessment');
  });
});
