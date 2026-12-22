import { NextResponse } from 'next/server';
import { existsSync } from 'node:fs';
import path from 'node:path';

export const dynamic = 'force-dynamic';

export async function GET() {
  const root = process.cwd();
  const kokoWebReady = existsSync(path.join(root, 'public', 'koko', 'index.html'));
  const kokoMcpReady = existsSync(path.join(root, 'packages', 'koko-agentic-mcp', 'index.mjs'));
  return NextResponse.json({
    ok: kokoWebReady && kokoMcpReady,
    app: 'KOKO AGENTIC',
    version: '0.3.0',
    network: 'Robinhood Chain',
    chainId: 4663,
    kokoWebReady,
    kokoMcpReady,
    mode: 'KOKO browser core + KOKO API layer',
  }, { status: kokoWebReady && kokoMcpReady ? 200 : 503 });
}
