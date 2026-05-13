import type { QualysApiClient } from '../client/qualys-api.js';

export interface KbVuln {
  qid: number;
  title: string;
  severity: number;
  cveList: string[];
  solution: string;
  published: string;
  category: string;
  patchable: boolean;
  threatIntel: { activeAttacks: boolean; highDataLoss: boolean; highLateral: boolean };
}

interface KbXmlResponse {
  KNOWLEDGE_BASE_VULN_LIST_OUTPUT?: {
    RESPONSE?: {
      VULN_LIST?: {
        VULN?: KbXmlVuln[];
      };
    };
  };
}

interface KbXmlVuln {
  QID?: number;
  TITLE?: string;
  SEVERITY_LEVEL?: number;
  CVE_LIST?: { CVE?: Array<{ ID?: string }> };
  SOLUTION?: string;
  PUBLISHED_DATETIME?: string;
  CATEGORY?: string;
  PATCHABLE?: number;
  THREAT_INTELLIGENCE?: {
    THREAT_INTEL?: Array<{ '@_id'?: string }>;
  };
}

export async function lookupByQid(client: QualysApiClient, qid: number): Promise<KbVuln | null> {
  const data = await client.postForm<KbXmlResponse>(
    '/api/2.0/fo/knowledge_base/vuln/',
    {
      action: 'list',
      ids: qid,
      details: 'All',
    },
    { cacheKey: `kb:qid:${qid}` }
  );

  const vulns = data?.KNOWLEDGE_BASE_VULN_LIST_OUTPUT?.RESPONSE?.VULN_LIST?.VULN;
  if (!vulns || vulns.length === 0) return null;
  return parseKbVuln(vulns[0]);
}

export async function lookupByCve(client: QualysApiClient, cve: string): Promise<KbVuln[]> {
  const sanitized = cve.replace(/[^A-Za-z0-9-]/g, '');
  const data = await client.postForm<KbXmlResponse>(
    '/api/2.0/fo/knowledge_base/vuln/',
    {
      action: 'list',
      details: 'All',
      cve: sanitized,
    },
    { cacheKey: `kb:cve:${sanitized}` }
  );

  const vulns = data?.KNOWLEDGE_BASE_VULN_LIST_OUTPUT?.RESPONSE?.VULN_LIST?.VULN;
  if (!vulns) return [];
  return vulns.map(parseKbVuln);
}

export async function searchKb(
  client: QualysApiClient,
  query: string,
  limit = 10
): Promise<KbVuln[]> {
  const data = await client.postForm<KbXmlResponse>(
    '/api/2.0/fo/knowledge_base/vuln/',
    {
      action: 'list',
      details: 'All',
      title: query,
      truncation_limit: limit,
    },
    { cacheKey: `kb:search:${query}:${limit}` }
  );

  const vulns = data?.KNOWLEDGE_BASE_VULN_LIST_OUTPUT?.RESPONSE?.VULN_LIST?.VULN;
  if (!vulns) return [];
  return vulns.map(parseKbVuln);
}

function parseKbVuln(v: KbXmlVuln): KbVuln {
  const cveList = v.CVE_LIST?.CVE?.map((c) => c.ID ?? '').filter(Boolean) ?? [];
  const threatIntels = v.THREAT_INTELLIGENCE?.THREAT_INTEL ?? [];
  const threatIds = threatIntels.map((t) => t['@_id'] ?? '');

  return {
    qid: v.QID ?? 0,
    title: v.TITLE ?? '',
    severity: v.SEVERITY_LEVEL ?? 1,
    cveList,
    solution: v.SOLUTION ?? '',
    published: v.PUBLISHED_DATETIME ?? '',
    category: v.CATEGORY ?? '',
    patchable: v.PATCHABLE === 1,
    threatIntel: {
      activeAttacks: threatIds.includes('active_attacks'),
      highDataLoss: threatIds.includes('high_data_loss'),
      highLateral: threatIds.includes('high_lateral_movement'),
    },
  };
}
