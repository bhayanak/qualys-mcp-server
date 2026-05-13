import type { QualysApiClient } from '../client/qualys-api.js';

export interface WebApp {
  id: number;
  name: string;
  url: string;
  riskScore: number;
  lastScan: string;
  vulnCount: { critical: number; high: number; medium: number; low: number; info: number };
}

export interface WasFinding {
  id: number;
  qid: number;
  name: string;
  severity: number;
  url: string;
  status: string;
  firstDetected: string;
  lastDetected: string;
}

interface WasAppResponse {
  ServiceResponse?: {
    data?: Array<{
      WebApp?: {
        id?: number;
        name?: string;
        url?: string;
        riskScore?: number;
        lastScan?: { launchedDate?: string };
        vulnCount?: Record<string, number>;
      };
    }>;
    count?: number;
  };
}

interface WasFindingResponse {
  ServiceResponse?: {
    data?: Array<{
      WasFinding?: {
        id?: number;
        qid?: number;
        name?: string;
        severity?: number;
        url?: string;
        status?: string;
        firstDetectedDate?: string;
        lastDetectedDate?: string;
      };
    }>;
  };
}

export async function listWebApps(client: QualysApiClient, limit = 50): Promise<WebApp[]> {
  const data = await client.requestJson<WasAppResponse>('/api/3.0/was/webapp', {
    params: { truncation_limit: limit },
    cacheKey: `was:apps:${limit}`,
  });

  return (data?.ServiceResponse?.data ?? []).map((entry) => {
    const app = entry.WebApp ?? {};
    return {
      id: app.id ?? 0,
      name: app.name ?? '',
      url: app.url ?? '',
      riskScore: app.riskScore ?? 0,
      lastScan: app.lastScan?.launchedDate ?? '',
      vulnCount: {
        critical: app.vulnCount?.['5'] ?? 0,
        high: app.vulnCount?.['4'] ?? 0,
        medium: app.vulnCount?.['3'] ?? 0,
        low: app.vulnCount?.['2'] ?? 0,
        info: app.vulnCount?.['1'] ?? 0,
      },
    };
  });
}

export async function getFindings(
  client: QualysApiClient,
  filters: { webAppId?: number; severity?: number; limit?: number } = {}
): Promise<WasFinding[]> {
  const params: Record<string, string | number | boolean | undefined> = {
    truncation_limit: filters.limit ?? 50,
  };
  if (filters.webAppId) params.webAppId = filters.webAppId;
  if (filters.severity) params.severity = filters.severity;

  const data = await client.requestJson<WasFindingResponse>('/api/3.0/was/finding', {
    params,
    cacheKey: `was:findings:${JSON.stringify(filters)}`,
  });

  return (data?.ServiceResponse?.data ?? []).map((entry) => {
    const f = entry.WasFinding ?? {};
    return {
      id: f.id ?? 0,
      qid: f.qid ?? 0,
      name: f.name ?? '',
      severity: f.severity ?? 1,
      url: f.url ?? '',
      status: f.status ?? '',
      firstDetected: f.firstDetectedDate ?? '',
      lastDetected: f.lastDetectedDate ?? '',
    };
  });
}
