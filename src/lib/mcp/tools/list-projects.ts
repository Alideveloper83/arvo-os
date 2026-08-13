import { defineTool } from "@lovable.dev/mcp-js";
import { z } from "zod";
import { initialProjects } from "@/domains/projects";

export default defineTool({
  name: "list_projects",
  title: "List projects",
  description: "List all projects in the Arvo workspace with their stage, progress, and current task.",
  inputSchema: {
    status: z
      .enum(["all", "active", "paused", "completed"])
      .optional()
      .describe("Filter by project status. Defaults to all."),
  },
  annotations: { readOnlyHint: true, idempotentHint: true, openWorldHint: false },
  handler: ({ status }) => {
    const filter = status ?? "all";
    const rows = initialProjects
      .filter((p) => (filter === "all" ? true : p.status === filter))
      .map((p) => ({
        id: p.id,
        name: p.name,
        status: p.status,
        stage: p.stage,
        progress: p.progress,
        currentTask: p.currentTask,
        lastOpened: p.lastOpened,
      }));
    return {
      content: [{ type: "text", text: JSON.stringify(rows, null, 2) }],
      structuredContent: { projects: rows },
    };
  },
});
