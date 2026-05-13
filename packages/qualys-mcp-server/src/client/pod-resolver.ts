export interface PodUrls {
  apiUrl: string;
  gatewayUrl: string;
}

const POD_MAP: Record<string, PodUrls> = {
  US1: {
    apiUrl: 'https://qualysapi.qualys.com',
    gatewayUrl: 'https://gateway.qg1.apps.qualys.com',
  },
  US2: {
    apiUrl: 'https://qualysapi.qg2.apps.qualys.com',
    gatewayUrl: 'https://gateway.qg2.apps.qualys.com',
  },
  US3: {
    apiUrl: 'https://qualysapi.qg3.apps.qualys.com',
    gatewayUrl: 'https://gateway.qg3.apps.qualys.com',
  },
  US4: {
    apiUrl: 'https://qualysapi.qg4.apps.qualys.com',
    gatewayUrl: 'https://gateway.qg4.apps.qualys.com',
  },
  EU1: {
    apiUrl: 'https://qualysapi.qualys.eu',
    gatewayUrl: 'https://gateway.qg1.apps.qualys.eu',
  },
  EU2: {
    apiUrl: 'https://qualysapi.qg2.apps.qualys.eu',
    gatewayUrl: 'https://gateway.qg2.apps.qualys.eu',
  },
  EU3: {
    apiUrl: 'https://qualysapi.qg3.apps.qualys.eu',
    gatewayUrl: 'https://gateway.qg3.apps.qualys.eu',
  },
  IN1: {
    apiUrl: 'https://qualysapi.qg1.apps.qualys.in',
    gatewayUrl: 'https://gateway.qg1.apps.qualys.in',
  },
  CA1: {
    apiUrl: 'https://qualysapi.qg1.apps.qualys.ca',
    gatewayUrl: 'https://gateway.qg1.apps.qualys.ca',
  },
  AE1: {
    apiUrl: 'https://qualysapi.qg1.apps.qualys.ae',
    gatewayUrl: 'https://gateway.qg1.apps.qualys.ae',
  },
  UK1: {
    apiUrl: 'https://qualysapi.qg1.apps.qualys.co.uk',
    gatewayUrl: 'https://gateway.qg1.apps.qualys.co.uk',
  },
  AU1: {
    apiUrl: 'https://qualysapi.qg1.apps.qualys.com.au',
    gatewayUrl: 'https://gateway.qg1.apps.qualys.com.au',
  },
  KSA1: {
    apiUrl: 'https://qualysapi.qg1.apps.qualys.sa',
    gatewayUrl: 'https://gateway.qg1.apps.qualys.sa',
  },
};

export function resolvePod(pod: string): PodUrls {
  const normalized = pod.toUpperCase().trim();
  const urls = POD_MAP[normalized];
  if (!urls) {
    const valid = Object.keys(POD_MAP).join(', ');
    throw new Error(`Unknown Qualys POD "${pod}". Valid PODs: ${valid}`);
  }
  return urls;
}

export function listPods(): string[] {
  return Object.keys(POD_MAP);
}
