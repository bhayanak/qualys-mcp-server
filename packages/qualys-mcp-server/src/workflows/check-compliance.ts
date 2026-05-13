import type { QualysApiClient } from '../client/qualys-api.js';
import * as compliance from '../aggregators/compliance.js';
import { formatSection, formatTable, formatError } from '../utils/formatter.js';

export interface CheckComplianceParams {
  framework?: 'PCI' | 'HIPAA' | 'CIS' | 'NIST' | 'SOC2';
  includeExceptions: boolean;
}

export async function checkCompliance(
  client: QualysApiClient,
  params: CheckComplianceParams
): Promise<string> {
  const { framework, includeExceptions } = params;
  const sections: string[] = [];
  const errors: string[] = [];

  sections.push(`# Compliance Report${framework ? ` — ${framework}` : ''}\n`);

  try {
    const postures = await compliance.getPosture(client, {
      framework: framework ?? undefined,
    });

    if (postures.length === 0) {
      sections.push('_No compliance policies found for the specified framework._\n');
      return sections.join('\n');
    }

    const rows = postures.map((p) => [
      p.policyName,
      p.framework || '-',
      String(p.totalControls),
      String(p.passed),
      String(p.failed),
      `${p.passRate}%`,
      p.lastEvaluated || '-',
    ]);
    sections.push(
      formatSection(
        'Policy Posture',
        formatTable(
          ['Policy', 'Framework', 'Total', 'Passed', 'Failed', 'Pass Rate', 'Last Eval'],
          rows
        )
      )
    );

    const failingPolicies = postures.filter((p) => p.failed > 0);
    for (const policy of failingPolicies.slice(0, 3)) {
      try {
        const controls = await compliance.getFailedControls(client, policy.policyId);
        if (controls.length > 0) {
          const controlRows = controls
            .slice(0, 10)
            .map((c) => [
              String(c.controlId),
              c.statement.slice(0, 80),
              String(c.severity),
              String(c.hostCount),
            ]);
          sections.push(
            formatSection(
              `Failed Controls — ${policy.policyName}`,
              formatTable(['ID', 'Control', 'Severity', 'Hosts'], controlRows)
            )
          );
        }
      } catch (e) {
        errors.push(formatError(`Controls:${policy.policyName}`, e));
      }
    }

    if (includeExceptions) {
      sections.push(
        formatSection(
          'Exceptions',
          '_Exception tracking requires manual review of policy exceptions._\n'
        )
      );
    }
  } catch (e) {
    errors.push(formatError('Compliance', e));
  }

  if (errors.length > 0) {
    sections.push(formatSection('Warnings', errors.join('\n')));
  }

  return sections.join('\n');
}
