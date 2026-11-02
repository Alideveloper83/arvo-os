import { defineTool } from "@lovable.dev/mcp-js";
import { z } from "zod";
import { getProjects } from "@/domains/projects";

/**
 * Server-side handlers have no browser, so `getProjects()` always falls back to
 * the bundled demo seed. The results are labelled accordingly rather than
 * presented as the user's real workspace.
 */
const DEMO_NOTICE = "Demo fixture data — Arvo's real projects live in browser storage, which this endpoint cannot read.";

export default defineTool({
  name: "list_projects",
  title: "List projects (demo data)",
  description:
    "List Arvo's bundled demo projects with their stage, progress, and current task. Read-only sample data: the server cannot see the user's browser-local projects.",
  inputSchema: {
    status: z
      .enum(["all", "active", "paused", "completed"])
      .optional()
      .describe("Filter by project status. Defaults to all."),
  },
  annotations: { readOnlyHint: true, idempotentHint: true, openWorldHint: false },
  handler: ({ status }) => {
    const filter = status ?? "all";
    const rows = getProjects()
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
      content: [{ type: "text", text: `${DEMO_NOTICE}\n${JSON.stringify(rows, null, 2)}` }],
      structuredContent: { dataOrigin: "demo-fixture" as const, projects: rows },
    };
  },
});
