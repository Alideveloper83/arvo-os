import { defineTool } from "@lovable.dev/mcp-js";
import { z } from "zod";

export default defineTool({
  name: "create_note",
  title: "Create note",
  description:
    "Capture a quick note or idea into Arvo's inbox. Returns the created note with a timestamp.",
  inputSchema: {
    title: z.string().min(1).max(200).describe("Short title for the note."),
    body: z.string().max(5000).optional().describe("Optional body content."),
    projectId: z.string().optional().describe("Optional project ID to attach the note to."),
  },
  annotations: { readOnlyHint: false, destructiveHint: false, openWorldHint: false },
  handler: ({ title, body, projectId }) => {
    const note = {
      id: `note_${Date.now().toString(36)}`,
      title,
      body: body ?? "",
      projectId: projectId ?? null,
      createdAt: new Date().toISOString(),
    };
    return {
      content: [{ type: "text", text: `Created note "${title}" (${note.id}).` }],
      structuredContent: { note },
    };
  },
});
