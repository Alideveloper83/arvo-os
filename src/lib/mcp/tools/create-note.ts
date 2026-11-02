import { defineTool } from "@lovable.dev/mcp-js";
import { z } from "zod";

/**
 * Honest stub. Arvo keeps its inbox in browser localStorage, so a server-side
 * handler has no store to write to and no user to write for. Recording a note
 * here would silently vanish, so the tool reports failure instead of claiming
 * a creation that never happened. Real note capture arrives with server-backed
 * persistence (post-demo milestone).
 */
export default defineTool({
  name: "create_note",
  title: "Create note (unavailable)",
  description:
    "Not available in this build: Arvo stores notes in the browser, so this endpoint cannot persist one. Every call returns an error rather than a fake success.",
  inputSchema: {
    title: z.string().min(1).max(200).describe("Short title for the note."),
    body: z.string().max(5000).optional().describe("Optional body content."),
    projectId: z.string().optional().describe("Optional project ID to attach the note to."),
  },
  annotations: { readOnlyHint: false, destructiveHint: false, openWorldHint: false },
  handler: () => ({
    content: [
      {
        type: "text",
        text: "Not saved. This Arvo build stores notes in browser localStorage, which the MCP server cannot reach — nothing was written.",
      },
    ],
    isError: true,
  }),
});
