import { describe, it, expect } from 'vitest';
import { buildBasicAuthHeader } from '../../src/client/auth.js';

describe('auth', () => {
  it('builds a basic auth header', () => {
    const header = buildBasicAuthHeader('user', 'pass');
    expect(header).toBe(`Basic ${Buffer.from('user:pass').toString('base64')}`);
  });

  it('encodes special characters', () => {
    const header = buildBasicAuthHeader('u@ser', 'p@ss:w0rd');
    const decoded = Buffer.from(header.replace('Basic ', ''), 'base64').toString('utf-8');
    expect(decoded).toBe('u@ser:p@ss:w0rd');
  });
});
