import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';
import { QualysApiClient } from './client/qualys-api.js';
import type { QualysConfig } from './config.js';
import { investigate } from './workflows/investigate.js';
import { assessRisk } from './workflows/assess-risk.js';
import { checkCompliance } from './workflows/check-compliance.js';
import { planRemediation } from './workflows/plan-remediation.js';
import { securityOverview } from './workflows/security-overview.js';
import { reports } from './workflows/reports.js';
import { cacheStatus } from './workflows/cache.js';

export function createServer(config: QualysConfig): McpServer {
  const client = new QualysApiClient(config);

  const server = new McpServer({
    name: 'qualys-mcp-server',
    version: '0.1.0',
  });

  server.tool(
    'qualys_investigate',
    'Deep-dive any CVE, threat actor, hostname, IP, or free-text topic across Qualys modules',
    {
      target: z
        .string()
        .min(1)
        .max(200)
        .describe('CVE ID, threat actor, hostname, IP, or free-text topic'),
      depth: z
        .enum(['quick', 'standard', 'deep'])
        .optional()
        .default('standard')
        .describe('Investigation depth'),
      scope: z
        .enum(['all', 'vulns', 'threats', 'assets', 'edr', 'fim'])
        .optional()
        .default('all')
        .describe('Module scope to investigate'),
    },
    async (params) => {
      const result = await investigate(client, {
        target: params.target,
        depth: params.depth ?? 'standard',
        scope: params.scope ?? 'all',
      });
      return { content: [{ type: 'text', text: result }] };
    }
  );

  server.tool(
    'qualys_assess_risk',
    'Cross-domain risk assessment: VMs, cloud (AWS/Azure/GCP), web apps, certificates, assets',
    {
      scope: z
        .enum(['all', 'cloud', 'containers', 'web', 'certs', 'assets'])
        .describe('Risk domain to assess'),
      tag: z.string().max(100).optional().describe("Filter by asset tag (e.g., 'Production')"),
      assetGroup: z.string().max(100).optional().describe('Asset group filter'),
      provider: z.enum(['aws', 'azure', 'gcp']).optional().describe('Cloud provider filter'),
      assetId: z.string().max(100).optional().describe('Single asset deep-dive by IP or ID'),
    },
    async (params) => {
      const result = await assessRisk(client, {
        scope: params.scope,
        tag: params.tag,
        assetGroup: params.assetGroup,
        provider: params.provider,
        assetId: params.assetId,
      });
      return { content: [{ type: 'text', text: result }] };
    }
  );

  server.tool(
    'qualys_check_compliance',
    'Check compliance posture for PCI, HIPAA, CIS, NIST, SOC2 frameworks',
    {
      framework: z
        .enum(['PCI', 'HIPAA', 'CIS', 'NIST', 'SOC2'])
        .optional()
        .describe('Compliance framework to check'),
      includeExceptions: z
        .boolean()
        .optional()
        .default(false)
        .describe('Include exception details'),
    },
    async (params) => {
      const result = await checkCompliance(client, {
        framework: params.framework,
        includeExceptions: params.includeExceptions ?? false,
      });
      return { content: [{ type: 'text', text: result }] };
    }
  );

  server.tool(
    'qualys_plan_remediation',
    'Plan remediation: patch priorities, deployment status, mitigation coverage',
    {
      scope: z.enum(['all', 'patches', 'mitigations', 'program']).describe('Remediation scope'),
      severity: z
        .enum(['critical', 'high', 'moderate'])
        .optional()
        .describe('Filter by minimum severity'),
      cves: z
        .array(z.string().regex(/^CVE-\d{4}-\d+$/i))
        .max(20)
        .optional()
        .describe('Specific CVEs to check'),
      qids: z
        .array(z.number().int().positive())
        .max(20)
        .optional()
        .describe('Qualys QIDs to check'),
    },
    async (params) => {
      const result = await planRemediation(client, {
        scope: params.scope,
        severity: params.severity,
        cves: params.cves,
        qids: params.qids,
      });
      return { content: [{ type: 'text', text: result }] };
    }
  );

  server.tool(
    'qualys_security_overview',
    'Security briefing: daily/weekly/monthly summary of vulnerabilities, assets, certificates, cloud posture',
    {
      period: z
        .enum(['today', 'week', 'month'])
        .optional()
        .default('today')
        .describe('Time period'),
      quick: z.boolean().optional().default(false).describe('Fast snapshot (~2s) vs full briefing'),
    },
    async (params) => {
      const result = await securityOverview(client, {
        period: params.period ?? 'today',
        quick: params.quick ?? false,
      });
      return { content: [{ type: 'text', text: result }] };
    }
  );

  server.tool(
    'qualys_reports',
    'List, generate, download, or check status of Qualys reports',
    {
      action: z.enum(['list', 'generate', 'download', 'status']).describe('Report action'),
      reportId: z.string().max(50).optional().describe('Report ID'),
      reportType: z.string().max(50).optional().describe('Report type for generation'),
      format: z.enum(['pdf', 'csv', 'xml']).optional().describe('Output format'),
    },
    async (params) => {
      const result = await reports(client, {
        action: params.action,
        reportId: params.reportId,
        reportType: params.reportType,
        format: params.format,
      });
      return { content: [{ type: 'text', text: result }] };
    }
  );

  server.tool(
    'qualys_cache_status',
    'View or clear the API response cache',
    {
      action: z.enum(['view', 'clear']).describe('Cache action'),
      module: z
        .string()
        .max(50)
        .optional()
        .describe('Specific module cache to clear (e.g., vmdr, kb, etm)'),
    },
    (params) => {
      const result = cacheStatus(client, {
        action: params.action,
        module: params.module,
      });
      return { content: [{ type: 'text', text: result }] };
    }
  );

  return server;
}
