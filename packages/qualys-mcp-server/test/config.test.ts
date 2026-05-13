import { describe, it, expect, afterEach } from 'vitest';
import { loadConfig } from '../src/config.js';

describe('config', () => {
  const origEnv = { ...process.env };

  afterEach(() => {
    process.env = { ...origEnv };
  });

  it('loads valid config from env', () => {
    process.env.QUALYS_MCP_USERNAME = 'user';
    process.env.QUALYS_MCP_PASSWORD = 'pass';
    process.env.QUALYS_MCP_POD = 'US1';
    const config = loadConfig();
    expect(config.username).toBe('user');
    expect(config.pod).toBe('US1');
    expect(config.baseUrl).toBe('https://qualysapi.qualys.com');
    expect(config.sslVerify).toBe(true);
    expect(config.timeoutMs).toBe(60000);
    expect(config.cacheTtlMs).toBe(300000);
  });

  it('throws on missing credentials', () => {
    delete process.env.QUALYS_MCP_USERNAME;
    delete process.env.QUALYS_MCP_PASSWORD;
    delete process.env.QUALYS_MCP_POD;
    expect(() => loadConfig()).toThrow('Missing required');
  });

  it('allows URL overrides', () => {
    process.env.QUALYS_MCP_USERNAME = 'user';
    process.env.QUALYS_MCP_PASSWORD = 'pass';
    process.env.QUALYS_MCP_POD = 'US1';
    process.env.QUALYS_MCP_BASE_URL = 'https://custom.qualys.com';
    const config = loadConfig();
    expect(config.baseUrl).toBe('https://custom.qualys.com');
  });

  it('rejects non-HTTPS base URL', () => {
    process.env.QUALYS_MCP_USERNAME = 'user';
    process.env.QUALYS_MCP_PASSWORD = 'pass';
    process.env.QUALYS_MCP_POD = 'US1';
    process.env.QUALYS_MCP_BASE_URL = 'http://insecure.com';
    expect(() => loadConfig()).toThrow('HTTPS');
  });

  it('parses SSL verify flag', () => {
    process.env.QUALYS_MCP_USERNAME = 'user';
    process.env.QUALYS_MCP_PASSWORD = 'pass';
    process.env.QUALYS_MCP_POD = 'US1';
    process.env.QUALYS_MCP_SSL_VERIFY = 'false';
    const config = loadConfig();
    expect(config.sslVerify).toBe(false);
  });

  it('parses custom timeout and cache TTL', () => {
    process.env.QUALYS_MCP_USERNAME = 'user';
    process.env.QUALYS_MCP_PASSWORD = 'pass';
    process.env.QUALYS_MCP_POD = 'US1';
    process.env.QUALYS_MCP_TIMEOUT_MS = '30000';
    process.env.QUALYS_MCP_CACHE_TTL_MS = '120000';
    const config = loadConfig();
    expect(config.timeoutMs).toBe(30000);
    expect(config.cacheTtlMs).toBe(120000);
  });
});
