import { describe, it, expect } from 'vitest';
import { resolvePod, listPods } from '../../src/client/pod-resolver.js';

describe('pod-resolver', () => {
  it('resolves US1 pod', () => {
    const urls = resolvePod('US1');
    expect(urls.apiUrl).toBe('https://qualysapi.qualys.com');
    expect(urls.gatewayUrl).toBe('https://gateway.qg1.apps.qualys.com');
  });

  it('resolves EU1 pod', () => {
    const urls = resolvePod('EU1');
    expect(urls.apiUrl).toBe('https://qualysapi.qualys.eu');
    expect(urls.gatewayUrl).toBe('https://gateway.qg1.apps.qualys.eu');
  });

  it('resolves IN1 pod', () => {
    const urls = resolvePod('IN1');
    expect(urls.apiUrl).toContain('qualys.in');
  });

  it('is case-insensitive', () => {
    const urls = resolvePod('us2');
    expect(urls.apiUrl).toContain('qg2');
  });

  it('throws on unknown pod', () => {
    expect(() => resolvePod('XX9')).toThrow('Unknown Qualys POD');
  });

  it('lists all pods', () => {
    const pods = listPods();
    expect(pods).toContain('US1');
    expect(pods).toContain('EU1');
    expect(pods).toContain('KSA1');
    expect(pods.length).toBe(13);
  });
});
