import { describe, it, expect, vi, beforeEach } from 'vitest';
import { QualysApiClient } from '../../src/client/qualys-api.js';
import type { QualysConfig } from '../../src/config.js';

function makeConfig(overrides: Partial<QualysConfig> = {}): QualysConfig {
  return {
    username: 'testuser',
    password: 'testpass',
    pod: 'US1',
    baseUrl: 'https://qualysapi.qualys.com',
    gatewayUrl: 'https://gateway.qg1.apps.qualys.com',
    sslVerify: true,
    timeoutMs: 5000,
    cacheTtlMs: 60000,
    ...overrides,
  };
}

describe('QualysApiClient', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('creates client with config', () => {
    const client = new QualysApiClient(makeConfig());
    expect(client).toBeDefined();
    expect(client.cache).toBeDefined();
  });

  it('returns cached data on cache hit', async () => {
    const client = new QualysApiClient(makeConfig());
    client.cache.set('test:key', { result: 42 });
    const data = await client.request<{ result: number }>('/test', { cacheKey: 'test:key' });
    expect(data.result).toBe(42);
  });

  it('rejects non-HTTPS URLs', async () => {
    const client = new QualysApiClient(makeConfig());
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(new Response('ok'));
    // SSRF: try to redirect to a different hostname
    await expect(client.request('https://evil.com/api')).rejects.toThrow('SSRF protection');
  });

  it('rejects hostname mismatch', async () => {
    const client = new QualysApiClient(makeConfig());
    await expect(client.request('https://attacker.example.com/steal')).rejects.toThrow(
      'SSRF protection'
    );
  });

  it('parses JSON response', async () => {
    const client = new QualysApiClient(makeConfig());
    const mockResp = new Response(JSON.stringify({ data: [1, 2, 3] }), {
      status: 200,
      headers: { 'content-type': 'application/json' },
    });
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(mockResp);
    const data = await client.request<{ data: number[] }>('/api/test');
    expect(data.data).toEqual([1, 2, 3]);
  });

  it('parses XML response', async () => {
    const client = new QualysApiClient(makeConfig());
    const xml = '<root><item>hello</item></root>';
    const mockResp = new Response(xml, {
      status: 200,
      headers: { 'content-type': 'text/xml' },
    });
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(mockResp);
    const data = await client.request<{ root: { item: string } }>('/api/test');
    expect(data.root.item).toBe('hello');
  });

  it('throws on HTTP error', async () => {
    const client = new QualysApiClient(makeConfig());
    const mockResp = new Response('Unauthorized', { status: 401 });
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(mockResp);
    await expect(client.request('/api/test')).rejects.toThrow('Qualys API 401');
  });

  it('sends POST form data', async () => {
    const client = new QualysApiClient(makeConfig());
    const mockResp = new Response(JSON.stringify({ ok: true }), {
      status: 200,
      headers: { 'content-type': 'application/json' },
    });
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValue(mockResp);
    await client.postForm('/api/test', { action: 'list', id: 123 });

    expect(fetchSpy).toHaveBeenCalledOnce();
    const [, opts] = fetchSpy.mock.calls[0];
    expect(opts?.method).toBe('POST');
  });

  it('uses gateway URL when specified', async () => {
    const client = new QualysApiClient(makeConfig());
    const mockResp = new Response(JSON.stringify({}), {
      status: 200,
      headers: { 'content-type': 'application/json' },
    });
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValue(mockResp);
    await client.requestJson('/rest/2.0/test', { useGateway: true });

    const calledUrl = fetchSpy.mock.calls[0][0] as string;
    expect(calledUrl).toContain('gateway.qg1.apps.qualys.com');
  });

  it('caches successful responses', async () => {
    const client = new QualysApiClient(makeConfig());
    const mockResp = new Response(JSON.stringify({ cached: true }), {
      status: 200,
      headers: { 'content-type': 'application/json' },
    });
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(mockResp);
    await client.request('/api/test', { cacheKey: 'test:cache' });
    expect(client.cache.get('test:cache')).toEqual({ cached: true });
  });
});
