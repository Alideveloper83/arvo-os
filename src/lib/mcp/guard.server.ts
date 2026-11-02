/**
 * MCP endpoint gate, applied in `src/server.ts` before the request reaches the
 * generated `/mcp` routes (the mcp-js Vite plugin owns those files and refuses
 * hand-edits, so the interception point is the server entry).
 *
 * The surface has no per-user authorization — Arvo's data lives in browser
 * storage, so a server handler can neither scope results nor persist writes.
 * Until a real auth boundary exists it stays off in production; dev and preview
 * serve it, and `ARVO_MCP_ENABLED=1` is the explicit production opt-in.
 */
export interface McpGateEnv {
  NODE_ENV?: string;
  ARVO_MCP_ENABLED?: string;
  ARVO_MCP_DISABLED?: string;
}

/**
 * `builtForProduction` defaults to Vite's build-time flag because `NODE_ENV` is
 * not reliably set in the deployed runtime (verified against a node-server
 * build, where it is absent). Either signal counts as production.
 */
export function isMcpEnabled(env: McpGateEnv = process.env, builtForProduction: boolean = import.meta.env.PROD): boolean {
  if (env.ARVO_MCP_DISABLED === "1") return false;
  if (!builtForProduction && env.NODE_ENV !== "production") return true;
  return env.ARVO_MCP_ENABLED === "1";
}

export function isMcpRequest(rawUrl: string): boolean {
  let pathname: string;
  try {
    pathname = decodeURIComponent(new URL(rawUrl).pathname).replace(/\/+$/, "") || "/";
  } catch {
    return false;
  }
  return pathname === "/mcp" || pathname === "/.mcp/list-tools" || pathname.startsWith("/.mcp/invoke-tool/") || pathname === "/.well-known/oauth-protected-resource";
}

export function mcpDisabledResponse(): Response {
  return new Response(JSON.stringify({ error: "mcp_disabled", message: "The MCP endpoint is not available in this deployment." }), {
    status: 404,
    headers: { "content-type": "application/json" },
  });
}
