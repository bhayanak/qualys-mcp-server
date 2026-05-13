import { describe, it, expect, vi } from 'vitest';
import * as was from '../../src/aggregators/was.js';
import * as edr from '../../src/aggregators/edr.js';
import * as fim from '../../src/aggregators/fim.js';
import * as pm from '../../src/aggregators/pm.js';
import * as certview from '../../src/aggregators/certview.js';
import * as csam from '../../src/aggregators/csam.js';
import * as cdr from '../../src/aggregators/cdr.js';
import * as kb from '../../src/aggregators/kb.js';
import type { QualysApiClient } from '../../src/client/qualys-api.js';
import { TtlCache } from '../../src/utils/cache.js';

function mockClient(jsonResponse = {}, xmlResponse = {}): QualysApiClient {
  return {
    cache: new TtlCache(60000),
    request: vi.fn().mockResolvedValue(xmlResponse),
    requestJson: vi.fn().mockResolvedValue(jsonResponse),
    postForm: vi.fn().mockResolvedValue(xmlResponse),
  } as unknown as QualysApiClient;
}

describe('was aggregator', () => {
  it('lists web apps', async () => {
    const client = mockClient({
      ServiceResponse: {
        data: [
          {
            WebApp: {
              id: 1,
              name: 'TestApp',
              url: 'https://test.com',
              riskScore: 75,
              lastScan: { launchedDate: '2024-01-01' },
              vulnCount: { '5': 2, '4': 5, '3': 10, '2': 3, '1': 1 },
            },
          },
        ],
      },
    });
    const apps = await was.listWebApps(client);
    expect(apps).toHaveLength(1);
    expect(apps[0].name).toBe('TestApp');
    expect(apps[0].vulnCount.critical).toBe(2);
  });

  it('gets findings', async () => {
    const client = mockClient({
      ServiceResponse: {
        data: [
          {
            WasFinding: {
              id: 1,
              qid: 150000,
              name: 'XSS',
              severity: 4,
              url: 'https://test.com/page',
              status: 'NEW',
              firstDetectedDate: '2024-01-01',
              lastDetectedDate: '2024-06-01',
            },
          },
        ],
      },
    });
    const findings = await was.getFindings(client, { webAppId: 1 });
    expect(findings).toHaveLength(1);
    expect(findings[0].name).toBe('XSS');
  });
});

describe('edr aggregator', () => {
  it('parses events', async () => {
    const client = mockClient({
      data: [
        {
          id: 'e1',
          hostname: 'ws01',
          eventType: 'ProcessCreation',
          severity: 4,
          description: 'Suspicious process',
          processName: 'cmd.exe',
          dateTime: '2024-06-01',
          mitreTactic: 'Execution',
          mitreTechnique: 'T1059',
        },
      ],
    });
    const events = await edr.getEvents(client);
    expect(events).toHaveLength(1);
    expect(events[0].hostname).toBe('ws01');
  });

  it('gets event summary', async () => {
    const client = mockClient({
      data: [
        { id: 'e1', eventType: 'ProcessCreation', severity: 4, mitreTactic: 'Execution' },
        { id: 'e2', eventType: 'NetworkConnection', severity: 3, mitreTactic: 'C2' },
      ],
    });
    const summary = await edr.getEventSummary(client);
    expect(summary.total).toBe(2);
    expect(summary.byType['ProcessCreation']).toBe(1);
    expect(summary.byMitre['Execution']).toBe(1);
  });
});

describe('fim aggregator', () => {
  it('parses events', async () => {
    const client = mockClient({
      data: [
        {
          id: 'f1',
          hostname: 'srv01',
          filePath: '/etc/passwd',
          action: 'Modified',
          severity: 5,
          dateTime: '2024-06-01',
          user: 'root',
          oldHash: 'abc',
          newHash: 'def',
        },
      ],
    });
    const events = await fim.getEvents(client);
    expect(events).toHaveLength(1);
    expect(events[0].filePath).toBe('/etc/passwd');
  });

  it('gets event summary', async () => {
    const client = mockClient({
      data: [
        { id: 'f1', action: 'Modified', severity: 5 },
        { id: 'f2', action: 'Created', severity: 3 },
      ],
    });
    const summary = await fim.getEventSummary(client);
    expect(summary.total).toBe(2);
    expect(summary.byAction['Modified']).toBe(1);
  });
});

describe('pm aggregator', () => {
  it('lists patch jobs', async () => {
    const client = mockClient({
      data: [
        {
          id: 'j1',
          title: 'Critical Patches',
          status: 'Completed',
          priority: 'High',
          totalAssets: 50,
          patchedAssets: 48,
          failedAssets: 2,
          cves: ['CVE-2024-1234'],
        },
      ],
    });
    const jobs = await pm.listPatchJobs(client);
    expect(jobs).toHaveLength(1);
    expect(jobs[0].title).toBe('Critical Patches');
    expect(jobs[0].failedAssets).toBe(2);
  });

  it('gets patch availability', async () => {
    const client = mockClient({
      data: [
        {
          qid: 12345,
          cve: 'CVE-2024-1234',
          patchAvailable: true,
          patchName: 'KB123',
          vendor: 'Microsoft',
        },
      ],
    });
    const patches = await pm.getPatchAvailability(client, [12345]);
    expect(patches).toHaveLength(1);
    expect(patches[0].patchAvailable).toBe(true);
  });

  it('returns empty for empty qids', async () => {
    const patches = await pm.getPatchAvailability(mockClient(), []);
    expect(patches).toHaveLength(0);
  });
});

describe('certview aggregator', () => {
  it('lists certificates', async () => {
    const now = new Date();
    const future = new Date(now.getTime() + 15 * 86_400_000).toISOString();
    const client = mockClient({
      data: [
        {
          id: 'c1',
          subject: 'example.com',
          issuer: "Let's Encrypt",
          validFrom: '2024-01-01',
          validTo: future,
          keySize: 2048,
          grade: 'A',
          hosts: ['example.com'],
        },
      ],
    });
    const certs = await certview.listCertificates(client);
    expect(certs).toHaveLength(1);
    expect(certs[0].subject).toBe('example.com');
    expect(certs[0].daysToExpiry).toBeLessThanOrEqual(15);
  });

  it('gets cert summary', async () => {
    const past = new Date(Date.now() - 86_400_000).toISOString();
    const soon = new Date(Date.now() + 10 * 86_400_000).toISOString();
    const far = new Date(Date.now() + 120 * 86_400_000).toISOString();
    const client = mockClient({
      data: [
        { id: 'c1', validTo: past, grade: 'F' },
        { id: 'c2', validTo: soon, grade: 'A' },
        { id: 'c3', validTo: far, grade: 'A' },
      ],
    });
    const summary = await certview.getCertSummary(client);
    expect(summary.total).toBe(3);
    expect(summary.expired).toBe(1);
    expect(summary.expiring30d).toBe(1);
  });
});

describe('csam aggregator', () => {
  it('searches assets', async () => {
    const client = mockClient({
      ServiceResponse: {
        data: [
          {
            HostAsset: {
              id: 1,
              address: '10.0.0.1',
              dnsHostName: 'srv01',
              os: 'Linux',
              tags: { list: [{ TagSimple: { name: 'Production' } }] },
              lastScanDateTime: '2024-06-01',
              vulnCount: 5,
              cloudProvider: 'AWS',
            },
          },
        ],
      },
    });
    const assets = await csam.searchAssets(client, { ip: '10.0.0.1' });
    expect(assets).toHaveLength(1);
    expect(assets[0].os).toBe('Linux');
    expect(assets[0].tags).toContain('Production');
  });

  it('gets asset summary', async () => {
    const client = mockClient({
      ServiceResponse: {
        data: [
          { HostAsset: { id: 1, os: 'Linux', cloudProvider: 'AWS', tags: { list: [] } } },
          { HostAsset: { id: 2, os: 'Windows', cloudProvider: 'Azure', tags: { list: [] } } },
        ],
      },
    });
    const summary = await csam.getAssetSummary(client);
    expect(summary.totalAssets).toBe(2);
    expect(summary.byOs['Linux']).toBe(1);
    expect(summary.byCloud['AWS']).toBe(1);
  });
});

describe('cdr aggregator', () => {
  it('gets cloud posture', async () => {
    const client = mockClient({
      data: [
        {
          controlId: 'ctrl1',
          controlName: 'Ensure MFA',
          severity: 5,
          status: 'FAIL',
          provider: 'aws',
          region: 'us-east-1',
          resourceId: 'arn:aws:iam::1234',
          resourceType: 'IAM',
        },
      ],
    });
    const findings = await cdr.getCloudPosture(client);
    expect(findings).toHaveLength(1);
    expect(findings[0].controlName).toBe('Ensure MFA');
  });

  it('gets cloud summary', async () => {
    const client = mockClient({
      data: [
        { controlId: 'c1', status: 'PASS', severity: 3, provider: 'aws' },
        { controlId: 'c2', status: 'FAIL', severity: 5, provider: 'aws' },
        { controlId: 'c3', status: 'FAIL', severity: 4, provider: 'azure' },
      ],
    });
    const summary = await cdr.getCloudSummary(client);
    expect(summary.totalControls).toBe(3);
    expect(summary.passing).toBe(1);
    expect(summary.failing).toBe(2);
    expect(summary.byProvider['aws']).toBe(2);
  });
});

describe('kb aggregator', () => {
  it('searches KB', async () => {
    const client = mockClient(
      {},
      {
        KNOWLEDGE_BASE_VULN_LIST_OUTPUT: {
          RESPONSE: {
            VULN_LIST: {
              VULN: [
                {
                  QID: 99999,
                  TITLE: 'Log4Shell',
                  SEVERITY_LEVEL: 5,
                  CVE_LIST: { CVE: [{ ID: 'CVE-2021-44228' }] },
                  SOLUTION: 'Upgrade log4j',
                  PATCHABLE: 1,
                  CATEGORY: 'General',
                },
              ],
            },
          },
        },
      }
    );
    const results = await kb.searchKb(client, 'Log4Shell');
    expect(results).toHaveLength(1);
    expect(results[0].title).toBe('Log4Shell');
    expect(results[0].patchable).toBe(true);
  });

  it('looks up by QID', async () => {
    const client = mockClient(
      {},
      {
        KNOWLEDGE_BASE_VULN_LIST_OUTPUT: {
          RESPONSE: {
            VULN_LIST: {
              VULN: [
                {
                  QID: 12345,
                  TITLE: 'Test Vuln',
                  SEVERITY_LEVEL: 3,
                },
              ],
            },
          },
        },
      }
    );
    const result = await kb.lookupByQid(client, 12345);
    expect(result).not.toBeNull();
    expect(result!.qid).toBe(12345);
  });

  it('returns null for missing QID', async () => {
    const client = mockClient({}, { KNOWLEDGE_BASE_VULN_LIST_OUTPUT: { RESPONSE: {} } });
    const result = await kb.lookupByQid(client, 99999);
    expect(result).toBeNull();
  });

  it('looks up by CVE', async () => {
    const client = mockClient(
      {},
      {
        KNOWLEDGE_BASE_VULN_LIST_OUTPUT: {
          RESPONSE: {
            VULN_LIST: {
              VULN: [
                {
                  QID: 111,
                  TITLE: 'CVE Match',
                  SEVERITY_LEVEL: 4,
                  CVE_LIST: { CVE: [{ ID: 'CVE-2024-1234' }] },
                },
              ],
            },
          },
        },
      }
    );
    const results = await kb.lookupByCve(client, 'CVE-2024-1234');
    expect(results).toHaveLength(1);
  });
});
