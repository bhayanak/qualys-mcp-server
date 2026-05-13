export type SeverityLevel = 'critical' | 'high' | 'medium' | 'low' | 'info';

export function numericToSeverity(level: number): SeverityLevel {
  if (level >= 5) return 'critical';
  if (level === 4) return 'high';
  if (level === 3) return 'medium';
  if (level === 2) return 'low';
  return 'info';
}

export function severityToEmoji(level: SeverityLevel): string {
  const map: Record<SeverityLevel, string> = {
    critical: '🔴',
    high: '🟠',
    medium: '🟡',
    low: '🔵',
    info: '⚪',
  };
  return map[level];
}

export function severityToNumeric(level: SeverityLevel): number {
  const map: Record<SeverityLevel, number> = {
    critical: 5,
    high: 4,
    medium: 3,
    low: 2,
    info: 1,
  };
  return map[level];
}

export function compareSeverity(a: SeverityLevel, b: SeverityLevel): number {
  return severityToNumeric(b) - severityToNumeric(a);
}
