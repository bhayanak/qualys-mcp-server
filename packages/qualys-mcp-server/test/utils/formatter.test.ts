import { describe, it, expect } from 'vitest';
import {
  formatSection,
  formatTable,
  formatSeverityBadge,
  formatCount,
  formatSeveritySummary,
  formatTimestamp,
  truncate,
  formatList,
  formatError,
} from '../../src/utils/formatter.js';

describe('formatter', () => {
  it('formats a section with title and content', () => {
    const result = formatSection('Test', 'Content here');
    expect(result).toBe('## Test\n\nContent here\n');
  });

  it('formats a table with headers and rows', () => {
    const result = formatTable(
      ['A', 'B'],
      [
        ['1', '2'],
        ['3', '4'],
      ]
    );
    expect(result).toContain('| A | B |');
    expect(result).toContain('| 1 | 2 |');
    expect(result).toContain('| 3 | 4 |');
  });

  it('formats empty table', () => {
    const result = formatTable(['A'], []);
    expect(result).toContain('No data');
  });

  it('formats severity badge', () => {
    const result = formatSeverityBadge(5);
    expect(result).toContain('CRITICAL');
    expect(result).toContain('🔴');
  });

  it('formats count', () => {
    expect(formatCount('Hosts', 1234)).toBe('- **Hosts**: 1,234');
  });

  it('formats severity summary', () => {
    const result = formatSeveritySummary({ critical: 5, high: 10, medium: 0, low: 3, info: 0 });
    expect(result).toContain('CRITICAL: 5');
    expect(result).toContain('HIGH: 10');
    expect(result).toContain('LOW: 3');
    expect(result).not.toContain('MEDIUM');
  });

  it('formats timestamp', () => {
    const result = formatTimestamp('2024-01-15T10:30:00.000Z');
    expect(result).toContain('2024-01-15');
    expect(result).toContain('UTC');
  });

  it('truncates long text', () => {
    const long = 'x'.repeat(300);
    expect(truncate(long, 100)).toHaveLength(100);
    expect(truncate(long, 100)).toMatch(/\.\.\.$/);
    expect(truncate('short')).toBe('short');
  });

  it('formats list', () => {
    expect(formatList(['a', 'b'])).toBe('- a\n- b\n');
    expect(formatList([])).toContain('None');
  });

  it('formats error', () => {
    expect(formatError('VMDR', new Error('timeout'))).toBe('⚠️ VMDR: timeout');
    expect(formatError('KB', 'string error')).toBe('⚠️ KB: string error');
  });
});
