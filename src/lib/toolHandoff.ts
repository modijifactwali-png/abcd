/**
 * Lightweight in-memory file handoff store for 1-click "Next Step" tool chains.
 * Files never touch storage or any server — they stay strictly in browser RAM
 * and are consumed once by the destination tool.
 */

export interface ToolHandoffPayload {
  file: File;
  fromTool: string;
  targetPath: string;
  createdAt: number;
}

let pendingHandoff: ToolHandoffPayload | null = null;

export function setToolHandoff(file: File, fromTool: string, targetPath: string): void {
  pendingHandoff = {
    file,
    fromTool,
    targetPath: normalizePath(targetPath),
    createdAt: Date.now(),
  };
}

export function consumeToolHandoff(expectedPath: string): { file: File; fromTool: string } | null {
  if (!pendingHandoff) return null;
  // Expire stale handoffs older than 2 minutes
  if (Date.now() - pendingHandoff.createdAt > 120_000) {
    pendingHandoff = null;
    return null;
  }
  if (normalizePath(expectedPath) !== pendingHandoff.targetPath) {
    return null;
  }
  const payload = pendingHandoff;
  pendingHandoff = null;
  return { file: payload.file, fromTool: payload.fromTool };
}

function normalizePath(p: string): string {
  const clean = p.trim();
  if (!clean || clean === '/') return '/';
  return clean.endsWith('/') ? clean : `${clean}/`;
}
