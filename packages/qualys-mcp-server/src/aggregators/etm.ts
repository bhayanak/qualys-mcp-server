import type { QualysApiClient } from '../client/qualys-api.js';

export interface ThreatIntel {
  id: string;
  title: string;
  description: string;
  severity: number;
  cves: string[];
  lastSeen: string;
  sources: string[];
}

export interface ExternalAsset {
  hostname: string;
  ip: string;
  ports: number[];
  services: string[];
  lastScan: string;
  riskScore: number;
}

interface EtmResponse {
  data?: Array<{
    id?: string;
    title?: string;
    description?: string;
    severity?: number;
    cves?: string[];
    lastSeen?: string;
    sources?: string[];
  }>;
  count?: number;
}

interface EtmAssetResponse {
  data?: Array<{
    hostname?: string;
    ip?: string;
    ports?: number[];
    services?: string[];
    lastScan?: string;
    riskScore?: number;
  }>;
}

export async function getThreatFeed(
  client: QualysApiClient,
  filters: { cve?: string; query?: string; limit?: number } = {}
): Promise<ThreatIntel[]> {
  const params: Record<string, string | number | boolean | undefined> = {
    limit: filters.limit ?? 20,
  };
  if (filters.cve) params.cve = filters.cve;
  if (filters.query) params.query = filters.query;

  const data = await client.requestJson<EtmResponse>('/rest/2.0/etm/threats', {
    useGateway: true,
    params,
    cacheKey: `etm:threats:${JSON.stringify(filters)}`,
  });

  return (data?.data ?? []).map((t) => ({
    id: t.id ?? '',
    title: t.title ?? '',
    description: t.description ?? '',
    severity: t.severity ?? 1,
    cves: t.cves ?? [],
    lastSeen: t.lastSeen ?? '',
    sources: t.sources ?? [],
  }));
}

export async function getExternalAssets(
  client: QualysApiClient,
  limit = 50
): Promise<ExternalAsset[]> {
  const data = await client.requestJson<EtmAssetResponse>('/rest/2.0/etm/assets', {
    useGateway: true,
    params: { limit },
    cacheKey: `etm:assets:${limit}`,
  });

  return (data?.data ?? []).map((a) => ({
    hostname: a.hostname ?? '',
    ip: a.ip ?? '',
    ports: a.ports ?? [],
    services: a.services ?? [],
    lastScan: a.lastScan ?? '',
    riskScore: a.riskScore ?? 0,
  }));
}
