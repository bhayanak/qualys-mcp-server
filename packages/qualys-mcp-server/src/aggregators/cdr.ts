import type { QualysApiClient } from '../client/qualys-api.js';

export interface CloudFinding {
  controlId: string;
  controlName: string;
  severity: number;
  status: string;
  provider: string;
  region: string;
  resourceId: string;
  resourceType: string;
  lastEvaluated: string;
}

export interface CloudSummary {
  totalControls: number;
  passing: number;
  failing: number;
  bySeverity: Record<number, number>;
  byProvider: Record<string, number>;
}

interface CdrResponse {
  data?: Array<{
    controlId?: string;
    controlName?: string;
    severity?: number;
    status?: string;
    provider?: string;
    region?: string;
    resourceId?: string;
    resourceType?: string;
    lastEvaluated?: string;
  }>;
  count?: number;
}

export async function getCloudPosture(
  client: QualysApiClient,
  filters: { provider?: string; severity?: number; limit?: number } = {}
): Promise<CloudFinding[]> {
  const params: Record<string, string | number | boolean | undefined> = {
    limit: filters.limit ?? 100,
  };
  if (filters.provider) params.provider = filters.provider;
  if (filters.severity) params.severity = filters.severity;

  const data = await client.requestJson<CdrResponse>('/rest/2.0/cloudview/posture', {
    useGateway: true,
    params,
    cacheKey: `cdr:posture:${JSON.stringify(filters)}`,
  });

  return (data?.data ?? []).map((f) => ({
    controlId: f.controlId ?? '',
    controlName: f.controlName ?? '',
    severity: f.severity ?? 1,
    status: f.status ?? '',
    provider: f.provider ?? '',
    region: f.region ?? '',
    resourceId: f.resourceId ?? '',
    resourceType: f.resourceType ?? '',
    lastEvaluated: f.lastEvaluated ?? '',
  }));
}

export async function getCloudSummary(client: QualysApiClient): Promise<CloudSummary> {
  const findings = await getCloudPosture(client, { limit: 1000 });
  const bySeverity: Record<number, number> = {};
  const byProvider: Record<string, number> = {};
  let passing = 0;
  let failing = 0;

  for (const f of findings) {
    bySeverity[f.severity] = (bySeverity[f.severity] ?? 0) + 1;
    byProvider[f.provider] = (byProvider[f.provider] ?? 0) + 1;
    if (f.status === 'PASS') passing++;
    else failing++;
  }

  return { totalControls: findings.length, passing, failing, bySeverity, byProvider };
}
