import type { QualysApiClient } from '../client/qualys-api.js';

export interface CompliancePosture {
  policyId: number;
  policyName: string;
  framework: string;
  totalControls: number;
  passed: number;
  failed: number;
  error: number;
  passRate: number;
  lastEvaluated: string;
}

export interface ComplianceControl {
  controlId: number;
  statement: string;
  status: string;
  severity: number;
  evidence: string;
  hostCount: number;
}

interface CompliancePostureResponse {
  data?: Array<{
    policyId?: number;
    policyName?: string;
    framework?: string;
    totalControls?: number;
    passed?: number;
    failed?: number;
    error?: number;
    lastEvaluated?: string;
  }>;
}

interface ComplianceControlResponse {
  data?: Array<{
    controlId?: number;
    statement?: string;
    status?: string;
    severity?: number;
    evidence?: string;
    hostCount?: number;
  }>;
}

export async function getPosture(
  client: QualysApiClient,
  filters: { framework?: string; policyId?: number } = {}
): Promise<CompliancePosture[]> {
  const params: Record<string, string | number | boolean | undefined> = {};
  if (filters.framework) params.framework = filters.framework;
  if (filters.policyId) params.policyId = filters.policyId;

  const data = await client.requestJson<CompliancePostureResponse>('/rest/2.0/compliance/posture', {
    useGateway: true,
    params,
    cacheKey: `compliance:posture:${JSON.stringify(filters)}`,
  });

  return (data?.data ?? []).map((p) => {
    const total = p.totalControls ?? 0;
    const passed = p.passed ?? 0;
    return {
      policyId: p.policyId ?? 0,
      policyName: p.policyName ?? '',
      framework: p.framework ?? '',
      totalControls: total,
      passed,
      failed: p.failed ?? 0,
      error: p.error ?? 0,
      passRate: total > 0 ? Math.round((passed / total) * 100) : 0,
      lastEvaluated: p.lastEvaluated ?? '',
    };
  });
}

export async function getFailedControls(
  client: QualysApiClient,
  policyId: number
): Promise<ComplianceControl[]> {
  const data = await client.requestJson<ComplianceControlResponse>(
    '/rest/2.0/compliance/controls',
    {
      useGateway: true,
      params: { policyId, status: 'FAIL' },
      cacheKey: `compliance:controls:${policyId}`,
    }
  );

  return (data?.data ?? []).map((c) => ({
    controlId: c.controlId ?? 0,
    statement: c.statement ?? '',
    status: c.status ?? '',
    severity: c.severity ?? 1,
    evidence: c.evidence ?? '',
    hostCount: c.hostCount ?? 0,
  }));
}
