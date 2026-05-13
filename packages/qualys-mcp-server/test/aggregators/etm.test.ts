import { describe, it, expect, vi } from 'vitest';
import * as etm from '../../src/aggregators/etm.js';
import type { QualysApiClient } from '../../src/client/qualys-api.js';
import { TtlCache } from '../../src/utils/cache.js';

function mockClient(response = {}): QualysApiClient {
  return {
    cache: new TtlCache(60000),
    request: vi.fn().mockResolvedValue(response),
    requestJson: vi.fn().mockResolvedValue(response),
    postForm: vi.fn().mockResolvedValue(response),
  } as unknown as QualysApiClient;
}

describe('etm aggregator', () => {
  it('parses threat feed', async () => {
    const client = mockClient({
      data: [
        {
          id: 't1',
          title: 'APT28',
          description: 'Russian threat group',
          severity: 5,
          cves: ['CVE-2024-1234'],
          lastSeen: '2024-06-01',
          sources: ['OSINT'],
        },
      ],
    });
    const threats = await etm.getThreatFeed(client, { cve: 'CVE-2024-1234' });
    expect(threats).toHaveLength(1);
    expect(threats[0].title).toBe('APT28');
    expect(threats[0].severity).toBe(5);
  });

  it('handles empty threat data', async () => {
    const client = mockClient({ data: [] });
    const threats = await etm.getThreatFeed(client);
    expect(threats).toHaveLength(0);
  });

  it('parses external assets', async () => {
    const client = mockClient({
      data: [
        {
          hostname: 'example.com',
          ip: '1.2.3.4',
          ports: [80, 443],
          services: ['HTTP', 'HTTPS'],
          lastScan: '2024-06-01',
          riskScore: 85,
        },
      ],
    });
    const assets = await etm.getExternalAssets(client);
    expect(assets).toHaveLength(1);
    expect(assets[0].hostname).toBe('example.com');
    expect(assets[0].riskScore).toBe(85);
  });

  it('handles empty external assets', async () => {
    const client = mockClient({});
    const assets = await etm.getExternalAssets(client);
    expect(assets).toHaveLength(0);
  });
});
