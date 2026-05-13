import * as vscode from 'vscode';

export function activate(context: vscode.ExtensionContext) {
  const serverPath = vscode.Uri.joinPath(
    context.extensionUri,
    'dist',
    'server',
    'index.js'
  ).fsPath;

  const emitter = new vscode.EventEmitter<void>();
  context.subscriptions.push(
    vscode.workspace.onDidChangeConfiguration((e) => {
      if (e.affectsConfiguration('qualysMcp')) emitter.fire();
    })
  );

  const disposable = vscode.lm.registerMcpServerDefinitionProvider('qualys-mcp', {
    onDidChangeMcpServerDefinitions: emitter.event,
    provideMcpServerDefinitions(_token: vscode.CancellationToken) {
      const config = vscode.workspace.getConfiguration('qualysMcp');

      return [
        new vscode.McpStdioServerDefinition(
          'Qualys MCP Server',
          process.execPath,
          [serverPath],
          {
            QUALYS_MCP_USERNAME: config.get<string>('username') ?? '',
            QUALYS_MCP_PASSWORD: config.get<string>('password') ?? '',
            QUALYS_MCP_POD: config.get<string>('pod') ?? 'US1',
            QUALYS_MCP_BASE_URL: config.get<string>('baseUrl') ?? '',
            QUALYS_MCP_GATEWAY_URL: config.get<string>('gatewayUrl') ?? '',
            QUALYS_MCP_SSL_VERIFY: String(config.get<boolean>('sslVerify') ?? true),
            QUALYS_MCP_TIMEOUT_MS: String(config.get<number>('timeoutMs') ?? 60000),
            QUALYS_MCP_CACHE_TTL_MS: String(config.get<number>('cacheTtlMs') ?? 300000),
          },
          '0.1.0'
        ),
      ];
    },
  });
  context.subscriptions.push(disposable);
}

export function deactivate() {}
