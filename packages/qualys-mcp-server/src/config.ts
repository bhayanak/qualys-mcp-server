import { resolvePod } from './client/pod-resolver.js';

export interface QualysConfig {
  username: string;
  password: string;
  pod: string;
  baseUrl: string;
  gatewayUrl: string;
  sslVerify: boolean;
  timeoutMs: number;
  cacheTtlMs: number;
}

export function loadConfig(): QualysConfig {
  const username = process.env.QUALYS_MCP_USERNAME ?? '';
  const password = process.env.QUALYS_MCP_PASSWORD ?? '';
  const pod = process.env.QUALYS_MCP_POD ?? '';

  if (!username || !password || !pod) {
    throw new Error(
      'Missing required environment variables: QUALYS_MCP_USERNAME, QUALYS_MCP_PASSWORD, QUALYS_MCP_POD. ' +
        'Configure them in VS Code settings (qualysMcp.*) or set them directly.'
    );
  }

  const podUrls = resolvePod(pod);

  const baseUrl = process.env.QUALYS_MCP_BASE_URL || podUrls.apiUrl;
  const gatewayUrl = process.env.QUALYS_MCP_GATEWAY_URL || podUrls.gatewayUrl;

  if (!baseUrl.startsWith('https://')) {
    throw new Error('QUALYS_MCP_BASE_URL must use HTTPS');
  }
  if (!gatewayUrl.startsWith('https://')) {
    throw new Error('QUALYS_MCP_GATEWAY_URL must use HTTPS');
  }

  return {
    username,
    password,
    pod: pod.toUpperCase(),
    baseUrl,
    gatewayUrl,
    sslVerify: process.env.QUALYS_MCP_SSL_VERIFY !== 'false',
    timeoutMs: parseInt(process.env.QUALYS_MCP_TIMEOUT_MS ?? '60000', 10),
    cacheTtlMs: parseInt(process.env.QUALYS_MCP_CACHE_TTL_MS ?? '300000', 10),
  };
}
