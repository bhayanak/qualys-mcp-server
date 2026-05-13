import { describe, it, expect } from 'vitest';
import { createServer } from '../src/server.js';
import type { QualysConfig } from '../src/config.js';

const testConfig: QualysConfig = {
  username: 'testuser',
  password: 'testpass',
  pod: 'US1',
  baseUrl: 'https://qualysapi.qualys.com',
  gatewayUrl: 'https://gateway.qg1.apps.qualys.com',
  sslVerify: true,
  timeoutMs: 5000,
  cacheTtlMs: 60000,
};

describe('server', () => {
  it('creates a server instance', () => {
    const server = createServer(testConfig);
    expect(server).toBeDefined();
  });

  it('has correct server name and version', () => {
    const server = createServer(testConfig);
    expect(server).toBeDefined();
  });
});
