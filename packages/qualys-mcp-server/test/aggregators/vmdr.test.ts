import { describe, it, expect, vi } from 'vitest';
import * as vmdr from '../../src/aggregators/vmdr.js';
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

describe('vmdr aggregator', () => {
  it('parses detections from XML response', async () => {
    const client = mockClient({
      HOST_LIST_VM_DETECTION_OUTPUT: {
        RESPONSE: {
          HOST_LIST: {
            HOST: [
              {
                ID: 1,
                IP: '10.0.0.1',
                DNS: 'server1.local',
                DETECTION_LIST: {
                  DETECTION: [
                    {
                      QID: 12345,
                      SEVERITY: 5,
                      STATUS: 'New',
                      FIRST_FOUND_DATETIME: '2024-01-01',
                      LAST_FOUND_DATETIME: '2024-06-01',
                      RESULTS: 'Vuln found',
                      PORT: 443,
                      PROTOCOL: 'TCP',
                    },
                  ],
                },
              },
            ],
          },
        },
      },
    });

    const detections = await vmdr.getDetectionsByHost(client, { ips: '10.0.0.1' });
    expect(detections).toHaveLength(1);
    expect(detections[0].qid).toBe(12345);
    expect(detections[0].ip).toBe('10.0.0.1');
    expect(detections[0].severity).toBe(5);
    expect(detections[0].port).toBe(443);
  });

  it('handles empty host list', async () => {
    const client = mockClient({
      HOST_LIST_VM_DETECTION_OUTPUT: { RESPONSE: { HOST_LIST: {} } },
    });
    const detections = await vmdr.getDetectionsByHost(client, {});
    expect(detections).toHaveLength(0);
  });

  it('gets vuln summary', async () => {
    const client = mockClient({
      HOST_LIST_VM_DETECTION_OUTPUT: {
        RESPONSE: {
          HOST_LIST: {
            HOST: [
              {
                ID: 1,
                IP: '10.0.0.1',
                DETECTION_LIST: {
                  DETECTION: [
                    { QID: 1, SEVERITY: 5, STATUS: 'New' },
                    { QID: 2, SEVERITY: 4, STATUS: 'Active' },
                  ],
                },
              },
            ],
          },
        },
      },
    });

    const summary = await vmdr.getVulnSummary(client);
    expect(summary.totalHosts).toBe(1);
    expect(summary.totalDetections).toBe(2);
  });

  it('gets detections by CVE with empty qids', async () => {
    const result = await vmdr.getDetectionsByCve(mockClient(), []);
    expect(result).toHaveLength(0);
  });

  it('gets detections by CVE with qids', async () => {
    const client = mockClient({
      HOST_LIST_VM_DETECTION_OUTPUT: {
        RESPONSE: {
          HOST_LIST: {
            HOST: [
              {
                ID: 1,
                IP: '10.0.0.1',
                DETECTION_LIST: {
                  DETECTION: [{ QID: 123, SEVERITY: 3 }],
                },
              },
            ],
          },
        },
      },
    });
    const result = await vmdr.getDetectionsByCve(client, [123]);
    expect(result).toHaveLength(1);
  });
});
