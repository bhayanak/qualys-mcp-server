import type { QualysApiClient } from '../client/qualys-api.js';

export interface Certificate {
  id: string;
  subject: string;
  issuer: string;
  serialNumber: string;
  validFrom: string;
  validTo: string;
  daysToExpiry: number;
  keySize: number;
  signatureAlgorithm: string;
  hosts: string[];
  grade: string;
}

interface CertResponse {
  data?: Array<{
    id?: string;
    subject?: string;
    issuer?: string;
    serialNumber?: string;
    validFrom?: string;
    validTo?: string;
    keySize?: number;
    signatureAlgorithm?: string;
    hosts?: string[];
    grade?: string;
  }>;
  count?: number;
}

export async function listCertificates(
  client: QualysApiClient,
  filters: { expiringSoon?: boolean; grade?: string; limit?: number } = {}
): Promise<Certificate[]> {
  const params: Record<string, string | number | boolean | undefined> = {
    limit: filters.limit ?? 50,
  };
  if (filters.expiringSoon) params.expiringSoon = true;
  if (filters.grade) params.grade = filters.grade;

  const data = await client.requestJson<CertResponse>('/rest/2.0/certview/certificates', {
    useGateway: true,
    params,
    cacheKey: `certview:certs:${JSON.stringify(filters)}`,
  });

  const now = Date.now();
  return (data?.data ?? []).map((c) => {
    const validTo = c.validTo ?? '';
    const expiryMs = validTo ? new Date(validTo).getTime() - now : 0;
    return {
      id: c.id ?? '',
      subject: c.subject ?? '',
      issuer: c.issuer ?? '',
      serialNumber: c.serialNumber ?? '',
      validFrom: c.validFrom ?? '',
      validTo,
      daysToExpiry: Math.floor(expiryMs / 86_400_000),
      keySize: c.keySize ?? 0,
      signatureAlgorithm: c.signatureAlgorithm ?? '',
      hosts: c.hosts ?? [],
      grade: c.grade ?? '',
    };
  });
}

export async function getCertSummary(client: QualysApiClient): Promise<{
  total: number;
  expiring30d: number;
  expiring90d: number;
  expired: number;
  byGrade: Record<string, number>;
}> {
  const certs = await listCertificates(client, { limit: 500 });
  let expiring30d = 0;
  let expiring90d = 0;
  let expired = 0;
  const byGrade: Record<string, number> = {};

  for (const c of certs) {
    if (c.daysToExpiry < 0) expired++;
    else if (c.daysToExpiry <= 30) expiring30d++;
    else if (c.daysToExpiry <= 90) expiring90d++;
    if (c.grade) byGrade[c.grade] = (byGrade[c.grade] ?? 0) + 1;
  }

  return { total: certs.length, expiring30d, expiring90d, expired, byGrade };
}
