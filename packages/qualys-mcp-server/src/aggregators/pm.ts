import type { QualysApiClient } from '../client/qualys-api.js';

export interface PatchJob {
  id: string;
  title: string;
  status: string;
  priority: string;
  createdDate: string;
  scheduledDate: string;
  completedDate: string;
  totalAssets: number;
  patchedAssets: number;
  failedAssets: number;
  cves: string[];
}

export interface PatchAvailability {
  qid: number;
  cve: string;
  patchAvailable: boolean;
  patchName: string;
  vendor: string;
  superseded: boolean;
}

interface PmJobResponse {
  data?: Array<{
    id?: string;
    title?: string;
    status?: string;
    priority?: string;
    createdDate?: string;
    scheduledDate?: string;
    completedDate?: string;
    totalAssets?: number;
    patchedAssets?: number;
    failedAssets?: number;
    cves?: string[];
  }>;
}

interface PmPatchResponse {
  data?: Array<{
    qid?: number;
    cve?: string;
    patchAvailable?: boolean;
    patchName?: string;
    vendor?: string;
    superseded?: boolean;
  }>;
}

export async function listPatchJobs(
  client: QualysApiClient,
  filters: { status?: string; limit?: number } = {}
): Promise<PatchJob[]> {
  const params: Record<string, string | number | boolean | undefined> = {
    limit: filters.limit ?? 50,
  };
  if (filters.status) params.status = filters.status;

  const data = await client.requestJson<PmJobResponse>('/rest/2.0/pm/jobs', {
    useGateway: true,
    params,
    cacheKey: `pm:jobs:${JSON.stringify(filters)}`,
  });

  return (data?.data ?? []).map((j) => ({
    id: j.id ?? '',
    title: j.title ?? '',
    status: j.status ?? '',
    priority: j.priority ?? '',
    createdDate: j.createdDate ?? '',
    scheduledDate: j.scheduledDate ?? '',
    completedDate: j.completedDate ?? '',
    totalAssets: j.totalAssets ?? 0,
    patchedAssets: j.patchedAssets ?? 0,
    failedAssets: j.failedAssets ?? 0,
    cves: j.cves ?? [],
  }));
}

export async function getPatchAvailability(
  client: QualysApiClient,
  qids: number[]
): Promise<PatchAvailability[]> {
  if (qids.length === 0) return [];

  const data = await client.requestJson<PmPatchResponse>('/rest/2.0/pm/patches', {
    useGateway: true,
    params: { qids: qids.join(',') },
    cacheKey: `pm:patches:${qids.join(',')}`,
  });

  return (data?.data ?? []).map((p) => ({
    qid: p.qid ?? 0,
    cve: p.cve ?? '',
    patchAvailable: p.patchAvailable ?? false,
    patchName: p.patchName ?? '',
    vendor: p.vendor ?? '',
    superseded: p.superseded ?? false,
  }));
}
