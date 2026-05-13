import type { QualysApiClient } from '../client/qualys-api.js';

export interface Asset {
  id: number;
  ip: string;
  hostname: string;
  os: string;
  tags: string[];
  lastScan: string;
  vulnCount: number;
  trackingMethod: string;
  netbios: string;
  cloudProvider: string;
  cloudInstanceId: string;
}

export interface AssetSummary {
  totalAssets: number;
  byOs: Record<string, number>;
  byTag: Record<string, number>;
  byCloud: Record<string, number>;
}

interface CsamResponse {
  ServiceResponse?: {
    data?: Array<{
      HostAsset?: {
        id?: number;
        address?: string;
        dnsHostName?: string;
        os?: string;
        tags?: { list?: Array<{ TagSimple?: { name?: string } }> };
        lastScanDateTime?: string;
        vulnCount?: number;
        trackingMethod?: string;
        netbiosName?: string;
        cloudProvider?: string;
        cloudInstanceId?: string;
      };
    }>;
    count?: number;
  };
}

export async function searchAssets(
  client: QualysApiClient,
  filters: { ip?: string; hostname?: string; tag?: string; limit?: number } = {}
): Promise<Asset[]> {
  const params: Record<string, string | number | boolean | undefined> = {
    truncation_limit: filters.limit ?? 50,
  };
  if (filters.ip) params.ip = filters.ip;
  if (filters.hostname) params.hostname = filters.hostname;
  if (filters.tag) params.tagName = filters.tag;

  const data = await client.requestJson<CsamResponse>('/rest/2.0/search/am/hostasset', {
    useGateway: true,
    params,
    cacheKey: `csam:assets:${JSON.stringify(filters)}`,
  });

  return (data?.ServiceResponse?.data ?? []).map((entry) => {
    const a = entry.HostAsset ?? {};
    return {
      id: a.id ?? 0,
      ip: a.address ?? '',
      hostname: a.dnsHostName ?? '',
      os: a.os ?? '',
      tags: a.tags?.list?.map((t) => t.TagSimple?.name ?? '').filter(Boolean) ?? [],
      lastScan: a.lastScanDateTime ?? '',
      vulnCount: a.vulnCount ?? 0,
      trackingMethod: a.trackingMethod ?? '',
      netbios: a.netbiosName ?? '',
      cloudProvider: a.cloudProvider ?? '',
      cloudInstanceId: a.cloudInstanceId ?? '',
    };
  });
}

export async function getAssetSummary(client: QualysApiClient): Promise<AssetSummary> {
  const assets = await searchAssets(client, { limit: 1000 });
  const byOs: Record<string, number> = {};
  const byTag: Record<string, number> = {};
  const byCloud: Record<string, number> = {};

  for (const a of assets) {
    const osName = a.os || 'Unknown';
    byOs[osName] = (byOs[osName] ?? 0) + 1;
    for (const tag of a.tags) {
      byTag[tag] = (byTag[tag] ?? 0) + 1;
    }
    if (a.cloudProvider) {
      byCloud[a.cloudProvider] = (byCloud[a.cloudProvider] ?? 0) + 1;
    }
  }

  return { totalAssets: assets.length, byOs, byTag, byCloud };
}
