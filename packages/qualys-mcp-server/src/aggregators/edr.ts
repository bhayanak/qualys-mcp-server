import type { QualysApiClient } from '../client/qualys-api.js';

export interface EdrEvent {
  id: string;
  hostname: string;
  eventType: string;
  severity: number;
  description: string;
  processName: string;
  dateTime: string;
  mitreTactic: string;
  mitreTechnique: string;
}

interface EdrResponse {
  data?: Array<{
    id?: string;
    hostname?: string;
    eventType?: string;
    severity?: number;
    description?: string;
    processName?: string;
    dateTime?: string;
    mitreTactic?: string;
    mitreTechnique?: string;
  }>;
  count?: number;
}

export async function getEvents(
  client: QualysApiClient,
  filters: { hostname?: string; severity?: number; limit?: number; eventType?: string } = {}
): Promise<EdrEvent[]> {
  const params: Record<string, string | number | boolean | undefined> = {
    limit: filters.limit ?? 50,
  };
  if (filters.hostname) params.hostname = filters.hostname;
  if (filters.severity) params.severity = filters.severity;
  if (filters.eventType) params.eventType = filters.eventType;

  const data = await client.requestJson<EdrResponse>('/rest/2.0/edr/events', {
    useGateway: true,
    params,
    cacheKey: `edr:events:${JSON.stringify(filters)}`,
  });

  return (data?.data ?? []).map((e) => ({
    id: e.id ?? '',
    hostname: e.hostname ?? '',
    eventType: e.eventType ?? '',
    severity: e.severity ?? 1,
    description: e.description ?? '',
    processName: e.processName ?? '',
    dateTime: e.dateTime ?? '',
    mitreTactic: e.mitreTactic ?? '',
    mitreTechnique: e.mitreTechnique ?? '',
  }));
}

export async function getEventSummary(client: QualysApiClient): Promise<{
  total: number;
  bySeverity: Record<number, number>;
  byType: Record<string, number>;
  byMitre: Record<string, number>;
}> {
  const events = await getEvents(client, { limit: 500 });
  const bySeverity: Record<number, number> = {};
  const byType: Record<string, number> = {};
  const byMitre: Record<string, number> = {};

  for (const e of events) {
    bySeverity[e.severity] = (bySeverity[e.severity] ?? 0) + 1;
    byType[e.eventType] = (byType[e.eventType] ?? 0) + 1;
    if (e.mitreTactic) byMitre[e.mitreTactic] = (byMitre[e.mitreTactic] ?? 0) + 1;
  }

  return { total: events.length, bySeverity, byType, byMitre };
}
