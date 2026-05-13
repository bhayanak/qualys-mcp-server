import type { QualysApiClient } from '../client/qualys-api.js';
import { formatSection, formatTable } from '../utils/formatter.js';

export interface CacheParams {
  action: 'view' | 'clear';
  module?: string;
}

export function cacheStatus(client: QualysApiClient, params: CacheParams): string {
  const { action, module } = params;
  const sections: string[] = [];

  sections.push('# Cache Management\n');

  switch (action) {
    case 'view': {
      const stats = client.cache.stats();
      sections.push(
        formatSection(
          'Cache Statistics',
          `- **Total Entries**: ${stats.totalEntries}\n\n` +
            formatTable(
              ['Module', 'Entries'],
              Object.entries(stats.modules).map(([m, c]) => [m, String(c)])
            )
        )
      );
      break;
    }
    case 'clear': {
      const cleared = client.cache.clear(module ? `${module}:` : undefined);
      sections.push(
        formatSection(
          'Cache Cleared',
          module
            ? `Cleared ${cleared} entries from module **${module}**.\n`
            : `Cleared all ${cleared} entries.\n`
        )
      );
      break;
    }
  }

  return sections.join('\n');
}
