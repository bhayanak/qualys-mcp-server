import { describe, it, expect, vi } from 'vitest';
import { planRemediation } from '../../src/workflows/plan-remediation.js';
import type { QualysApiClient } from '../../src/client/qualys-api.js';
import { TtlCache } from '../../src/utils/cache.js';

function mockClient(): QualysApiClient {
  return {
    cache: new TtlCache(60000),
    request: vi.fn().mockResolvedValue({}),
    requestJson: vi.fn().mockResolvedValue({ data: [] }),
    postForm: vi.fn().mockResolvedValue({
      KNOWLEDGE_BASE_VULN_LIST_OUTPUT: {
        RESPONSE: { VULN_LIST: { VULN: [] } },
      },
      HOST_LIST_VM_DETECTION_OUTPUT: {
        RESPONSE: { HOST_LIST: { HOST: [] } },
      },
    }),
  } as unknown as QualysApiClient;
}

describe('plan-remediation workflow', () => {
  it('generates remediation plan for all scopes', async () => {
    const client = mockClient();
    const result = await planRemediation(client, { scope: 'all' });
    expect(result).toContain('Remediation Plan');
    expect(result).toContain('Mitigation Recommendations');
  });

  it('generates patch-focused plan', async () => {
    const client = mockClient();
    const result = await planRemediation(client, { scope: 'patches', severity: 'critical' });
    expect(result).toContain('Remediation Plan');
  });

  it('generates program status', async () => {
    const client = mockClient();
    const result = await planRemediation(client, { scope: 'program' });
    expect(result).toContain('Remediation Plan');
  });

  it('handles specific CVEs', async () => {
    const client = mockClient();
    const result = await planRemediation(client, {
      scope: 'patches',
      cves: ['CVE-2024-1234'],
    });
    expect(result).toContain('Remediation Plan');
  });
});
