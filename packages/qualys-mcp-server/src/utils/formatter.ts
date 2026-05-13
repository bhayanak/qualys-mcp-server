import { numericToSeverity, severityToEmoji, type SeverityLevel } from './severity.js';

export function formatSection(title: string, content: string): string {
  return `## ${title}\n\n${content}\n`;
}

export function formatTable(headers: string[], rows: string[][]): string {
  if (rows.length === 0) return '_No data available._\n';
  const header = `| ${headers.join(' | ')} |`;
  const separator = `| ${headers.map(() => '---').join(' | ')} |`;
  const body = rows.map((row) => `| ${row.join(' | ')} |`).join('\n');
  return `${header}\n${separator}\n${body}\n`;
}

export function formatSeverityBadge(severity: number): string {
  const level = numericToSeverity(severity);
  return `${severityToEmoji(level)} ${level.toUpperCase()} (${severity})`;
}

export function formatCount(label: string, count: number): string {
  return `- **${label}**: ${count.toLocaleString()}`;
}

export function formatSeveritySummary(counts: Record<SeverityLevel, number>): string {
  return Object.entries(counts)
    .filter(([, count]) => count > 0)
    .map(([level, count]) => {
      const sev = level as SeverityLevel;
      return `${severityToEmoji(sev)} ${sev.toUpperCase()}: ${count}`;
    })
    .join(' | ');
}

export function formatTimestamp(date: string | Date): string {
  const d = typeof date === 'string' ? new Date(date) : date;
  return d
    .toISOString()
    .replace('T', ' ')
    .replace(/\.\d+Z$/, ' UTC');
}

export function truncate(text: string, maxLen = 200): string {
  if (text.length <= maxLen) return text;
  return text.slice(0, maxLen - 3) + '...';
}

export function formatList(items: string[]): string {
  if (items.length === 0) return '_None_\n';
  return items.map((item) => `- ${item}`).join('\n') + '\n';
}

export function formatError(module: string, error: unknown): string {
  const msg = error instanceof Error ? error.message : String(error);
  return `⚠️ ${module}: ${msg}`;
}
