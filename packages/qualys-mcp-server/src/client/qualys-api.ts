import { XMLParser } from 'fast-xml-parser';
import { buildBasicAuthHeader } from './auth.js';
import { TtlCache } from '../utils/cache.js';
import type { QualysConfig } from '../config.js';

const xmlParser = new XMLParser({
  ignoreAttributes: false,
  attributeNamePrefix: '@_',
  isArray: (_name, jpath) => {
    const arrayPaths = [
      'HOST_LIST_VM_DETECTION_OUTPUT.RESPONSE.HOST_LIST.HOST',
      'HOST_LIST_VM_DETECTION_OUTPUT.RESPONSE.HOST_LIST.HOST.DETECTION_LIST.DETECTION',
      'KNOWLEDGE_BASE_VULN_LIST_OUTPUT.RESPONSE.VULN_LIST.VULN',
      'KNOWLEDGE_BASE_VULN_LIST_OUTPUT.RESPONSE.VULN_LIST.VULN.CVE_LIST.CVE',
      'HOST_LIST_OUTPUT.RESPONSE.HOST_LIST.HOST',
      'COMPLIANCE_SCAN_LIST_OUTPUT.RESPONSE.SCAN_LIST.SCAN',
    ];
    return arrayPaths.includes(jpath);
  },
});

export interface ApiRequestOptions {
  method?: 'GET' | 'POST';
  params?: Record<string, string | number | boolean | undefined>;
  body?: Record<string, string | number | boolean | undefined>;
  headers?: Record<string, string>;
  useGateway?: boolean;
  cacheKey?: string;
  cacheTtl?: number;
}

export class QualysApiClient {
  private readonly config: QualysConfig;
  private readonly authHeader: string;
  readonly cache: TtlCache;

  constructor(config: QualysConfig) {
    this.config = config;
    this.authHeader = buildBasicAuthHeader(config.username, config.password);
    this.cache = new TtlCache(config.cacheTtlMs);
  }

  async request<T = unknown>(path: string, options: ApiRequestOptions = {}): Promise<T> {
    const {
      method = 'GET',
      params,
      body,
      headers = {},
      useGateway = false,
      cacheKey,
      cacheTtl,
    } = options;

    if (cacheKey) {
      const cached = this.cache.get<T>(cacheKey);
      if (cached !== undefined) return cached;
    }

    const base = useGateway ? this.config.gatewayUrl : this.config.baseUrl;
    const url = new URL(path, base);

    if (params) {
      for (const [k, v] of Object.entries(params)) {
        if (v !== undefined) url.searchParams.set(k, String(v));
      }
    }

    this.validateUrl(url, base);

    const reqHeaders: Record<string, string> = {
      Authorization: this.authHeader,
      'X-Requested-With': 'qualys-mcp-server',
      ...headers,
    };

    let reqBody: string | URLSearchParams | undefined;
    if (body) {
      const formData = new URLSearchParams();
      for (const [k, v] of Object.entries(body)) {
        if (v !== undefined) formData.set(k, String(v));
      }
      reqBody = formData;
      reqHeaders['Content-Type'] = 'application/x-www-form-urlencoded';
    }

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), this.config.timeoutMs);

    try {
      const resp = await fetch(url.toString(), {
        method,
        headers: reqHeaders,
        body: reqBody,
        signal: controller.signal,
      });

      if (!resp.ok) {
        const text = await resp.text().catch(() => '');
        throw new Error(`Qualys API ${resp.status}: ${text.slice(0, 500)}`);
      }

      const contentType = resp.headers.get('content-type') ?? '';
      let data: T;

      if (contentType.includes('application/json')) {
        data = (await resp.json()) as T;
      } else if (contentType.includes('text/xml') || contentType.includes('application/xml')) {
        const text = await resp.text();
        data = xmlParser.parse(text) as T;
      } else {
        data = (await resp.text()) as T;
      }

      if (cacheKey) {
        this.cache.set(cacheKey, data, cacheTtl);
      }

      return data;
    } finally {
      clearTimeout(timeout);
    }
  }

  async requestJson<T = unknown>(path: string, options: ApiRequestOptions = {}): Promise<T> {
    return this.request<T>(path, {
      ...options,
      headers: { Accept: 'application/json', ...options.headers },
    });
  }

  async postForm<T = unknown>(
    path: string,
    body: Record<string, string | number | boolean | undefined>,
    options: ApiRequestOptions = {}
  ): Promise<T> {
    return this.request<T>(path, { ...options, method: 'POST', body });
  }

  private validateUrl(url: URL, allowedBase: string): void {
    const allowed = new URL(allowedBase);
    if (url.hostname !== allowed.hostname) {
      throw new Error(`SSRF protection: ${url.hostname} not allowed. Expected ${allowed.hostname}`);
    }
    if (url.protocol !== 'https:') {
      throw new Error('Only HTTPS requests are allowed');
    }
  }
}
