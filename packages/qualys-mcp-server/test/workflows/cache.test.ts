import { describe, it, expect, vi } from 'vitest';
import { cacheStatus } from '../../src/workflows/cache.js';
import type { QualysApiClient } from '../../src/client/qualys-api.js';
import { TtlCache } from '../../src/utils/cache.js';

function mockClient(): QualysApiClient {
  const cache = new TtlCache(60000);
  cache.set('vmdr:1', 'data1');
  cache.set('vmdr:2', 'data2');
  cache.set('kb:1', 'data3');
  return {
    cache,
    request: vi.fn(),
    requestJson: vi.fn(),
    postForm: vi.fn(),
  } as unknown as QualysApiClient;
}

describe('cache workflow', () => {
  it('views cache stats', () => {
    const client = mockClient();
    const result = cacheStatus(client, { action: 'view' });
    expect(result).toContain('Cache Statistics');
    expect(result).toContain('3');
  });

  it('clears all cache', () => {
    const client = mockClient();
    const result = cacheStatus(client, { action: 'clear' });
    expect(result).toContain('Cleared');
    expect(result).toContain('3');
  });

  it('clears module-specific cache', () => {
    const client = mockClient();
    const result = cacheStatus(client, { action: 'clear', module: 'vmdr' });
    expect(result).toContain('vmdr');
    expect(result).toContain('2');
  });
});
