import { describe, it, expect } from 'vitest';
import { TtlCache } from '../../src/utils/cache.js';

describe('TtlCache', () => {
  it('stores and retrieves values', () => {
    const cache = new TtlCache(60_000);
    cache.set('key1', 'value1');
    expect(cache.get('key1')).toBe('value1');
  });

  it('returns undefined for missing keys', () => {
    const cache = new TtlCache(60_000);
    expect(cache.get('nonexistent')).toBeUndefined();
  });

  it('expires entries after TTL', () => {
    const cache = new TtlCache(1);
    cache.set('key1', 'value1');
    // Manually expire by setting a past expiry
    cache.set('key2', 'value2', -1);
    expect(cache.get('key2')).toBeUndefined();
  });

  it('deletes entries', () => {
    const cache = new TtlCache(60_000);
    cache.set('key1', 'value1');
    expect(cache.delete('key1')).toBe(true);
    expect(cache.get('key1')).toBeUndefined();
  });

  it('clears all entries', () => {
    const cache = new TtlCache(60_000);
    cache.set('a:1', 'v1');
    cache.set('b:1', 'v2');
    const cleared = cache.clear();
    expect(cleared).toBe(2);
    expect(cache.get('a:1')).toBeUndefined();
  });

  it('clears entries by prefix', () => {
    const cache = new TtlCache(60_000);
    cache.set('vmdr:1', 'v1');
    cache.set('vmdr:2', 'v2');
    cache.set('kb:1', 'v3');
    const cleared = cache.clear('vmdr');
    expect(cleared).toBe(2);
    expect(cache.get('kb:1')).toBe('v3');
  });

  it('returns stats', () => {
    const cache = new TtlCache(60_000);
    cache.set('vmdr:a', 1);
    cache.set('vmdr:b', 2);
    cache.set('kb:c', 3);
    const stats = cache.stats();
    expect(stats.totalEntries).toBe(3);
    expect(stats.modules.vmdr).toBe(2);
    expect(stats.modules.kb).toBe(1);
  });

  it('prunes expired entries', () => {
    const cache = new TtlCache(60_000);
    cache.set('keep', 'value', 60_000);
    cache.set('expire', 'value', -1);
    const pruned = cache.prune();
    expect(pruned).toBe(1);
    expect(cache.get('keep')).toBe('value');
  });

  it('uses custom TTL per entry', () => {
    const cache = new TtlCache(1);
    cache.set('long', 'value', 60_000);
    expect(cache.get('long')).toBe('value');
  });
});
