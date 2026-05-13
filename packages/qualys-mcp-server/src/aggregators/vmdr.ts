import type { QualysApiClient } from '../client/qualys-api.js';

export interface VmdrDetection {
  qid: number;
  hostId: number;
  ip: string;
  hostname: string;
  severity: number;
  status: string;
  firstFound: string;
  lastFound: string;
  results: string;
  port: number | null;
  protocol: string;
}

export interface VulnSummary {
  totalHosts: number;
  totalDetections: number;
  bySeverity: Record<number, number>;
}

interface VmdrXmlResponse {
  HOST_LIST_VM_DETECTION_OUTPUT?: {
    RESPONSE?: {
      HOST_LIST?: {
        HOST?: VmdrXmlHost[];
      };
    };
  };
}

interface VmdrXmlHost {
  ID?: number;
  IP?: string;
  DNS?: string;
  DETECTION_LIST?: {
    DETECTION?: VmdrXmlDetection[];
  };
}

interface VmdrXmlDetection {
  QID?: number;
  SEVERITY?: number;
  STATUS?: string;
  FIRST_FOUND_DATETIME?: string;
  LAST_FOUND_DATETIME?: string;
  RESULTS?: string;
  PORT?: number;
  PROTOCOL?: string;
}

export async function getDetectionsByHost(
  client: QualysApiClient,
  filters: {
    ips?: string;
    ids?: string;
    qids?: string;
    severities?: string;
    status?: string;
    limit?: number;
  }
): Promise<VmdrDetection[]> {
  const body: Record<string, string | number | boolean | undefined> = {
    action: 'list',
    show_igs: 0,
    output_format: 'XML',
    truncation_limit: filters.limit ?? 50,
    ...filters,
  };

  const cacheKey = `vmdr:detections:${JSON.stringify(filters)}`;
  const data = await client.postForm<VmdrXmlResponse>(
    '/api/2.0/fo/asset/host/vm/detection/',
    body,
    { cacheKey }
  );

  const hosts = data?.HOST_LIST_VM_DETECTION_OUTPUT?.RESPONSE?.HOST_LIST?.HOST ?? [];
  const detections: VmdrDetection[] = [];

  for (const host of hosts) {
    for (const det of host.DETECTION_LIST?.DETECTION ?? []) {
      detections.push({
        qid: det.QID ?? 0,
        hostId: host.ID ?? 0,
        ip: host.IP ?? '',
        hostname: host.DNS ?? '',
        severity: det.SEVERITY ?? 1,
        status: det.STATUS ?? 'Unknown',
        firstFound: det.FIRST_FOUND_DATETIME ?? '',
        lastFound: det.LAST_FOUND_DATETIME ?? '',
        results: det.RESULTS ?? '',
        port: det.PORT ?? null,
        protocol: det.PROTOCOL ?? '',
      });
    }
  }

  return detections;
}

export async function getVulnSummary(client: QualysApiClient): Promise<VulnSummary> {
  const detections = await getDetectionsByHost(client, { severities: '3,4,5', limit: 1000 });
  const hostIds = new Set(detections.map((d) => d.hostId));
  const bySeverity: Record<number, number> = {};
  for (const d of detections) {
    bySeverity[d.severity] = (bySeverity[d.severity] ?? 0) + 1;
  }
  return {
    totalHosts: hostIds.size,
    totalDetections: detections.length,
    bySeverity,
  };
}

export async function getDetectionsByCve(
  client: QualysApiClient,
  qids: number[]
): Promise<VmdrDetection[]> {
  if (qids.length === 0) return [];
  return getDetectionsByHost(client, { qids: qids.join(',') });
}
