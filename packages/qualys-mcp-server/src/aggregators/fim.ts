import type { QualysApiClient } from '../client/qualys-api.js';

export interface FimEvent {
  id: string;
  hostname: string;
  filePath: string;
  action: string;
  severity: number;
  dateTime: string;
  user: string;
  oldHash: string;
  newHash: string;
}

interface FimResponse {
  data?: Array<{
    id?: string;
    hostname?: string;
    filePath?: string;
    action?: string;
    severity?: number;
    dateTime?: string;
    user?: string;
    oldHash?: string;
    newHash?: string;
  }>;
  count?: number;
}

export async function getEvents(
  client: QualysApiClient,
  filters: { hostname?: string; severity?: number; limit?: number; since?: string } = {}
): Promise<FimEvent[]> {
  const params: Record<string, string | number | boolean | undefined> = {
    limit: filters.limit ?? 50,
  };
  if (filters.hostname) params.hostname = filters.hostname;
  if (filters.severity) params.severity = filters.severity;
  if (filters.since) params.since = filters.since;

  const data = await client.requestJson<FimResponse>('/rest/2.0/fim/events', {
    useGateway: true,
    params,
    cacheKey: `fim:events:${JSON.stringify(filters)}`,
  });

  return (data?.data ?? []).map((e) => ({
    id: e.id ?? '',
    hostname: e.hostname ?? '',
    filePath: e.filePath ?? '',
    action: e.action ?? '',
    severity: e.severity ?? 1,
    dateTime: e.dateTime ?? '',
    user: e.user ?? '',
    oldHash: e.oldHash ?? '',
    newHash: e.newHash ?? '',
  }));
}

export async function getEventSummary(client: QualysApiClient): Promise<{
  total: number;
  bySeverity: Record<number, number>;
  byAction: Record<string, number>;
}> {
  const events = await getEvents(client, { limit: 500 });
  const bySeverity: Record<number, number> = {};
  const byAction: Record<string, number> = {};

  for (const e of events) {
    bySeverity[e.severity] = (bySeverity[e.severity] ?? 0) + 1;
    byAction[e.action] = (byAction[e.action] ?? 0) + 1;
  }

  return { total: events.length, bySeverity, byAction };
}
