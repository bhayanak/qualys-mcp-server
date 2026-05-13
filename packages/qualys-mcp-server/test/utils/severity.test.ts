import { describe, it, expect } from 'vitest';
import {
  numericToSeverity,
  severityToEmoji,
  severityToNumeric,
  compareSeverity,
} from '../../src/utils/severity.js';

describe('severity', () => {
  it('converts numeric to severity level', () => {
    expect(numericToSeverity(5)).toBe('critical');
    expect(numericToSeverity(6)).toBe('critical');
    expect(numericToSeverity(4)).toBe('high');
    expect(numericToSeverity(3)).toBe('medium');
    expect(numericToSeverity(2)).toBe('low');
    expect(numericToSeverity(1)).toBe('info');
    expect(numericToSeverity(0)).toBe('info');
  });

  it('returns emoji for severity', () => {
    expect(severityToEmoji('critical')).toBe('🔴');
    expect(severityToEmoji('high')).toBe('🟠');
    expect(severityToEmoji('medium')).toBe('🟡');
    expect(severityToEmoji('low')).toBe('🔵');
    expect(severityToEmoji('info')).toBe('⚪');
  });

  it('converts severity to numeric', () => {
    expect(severityToNumeric('critical')).toBe(5);
    expect(severityToNumeric('info')).toBe(1);
  });

  it('compares severities', () => {
    expect(compareSeverity('critical', 'low')).toBeLessThan(0);
    expect(compareSeverity('low', 'critical')).toBeGreaterThan(0);
    expect(compareSeverity('high', 'high')).toBe(0);
  });
});
