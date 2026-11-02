import { defineTool } from "@lovable.dev/mcp-js";
import { z } from "zod";
import { findProject } from "@/domains/projects";

const DEMO_NOTICE = "Demo fixture data — Arvo's real projects live in browser storage, which this endpoint cannot read.";

export default defineTool({
  name: "get_project",
  title: "Get project (demo data)",
  description:
    "Fetch full details for one bundled demo project by ID, e.g. 'p1'. Read-only sample data: the server cannot see the user's browser-local projects.",
  inputSchema: {
    id: z.string().min(1).max(100).describe("Project ID, e.g. 'p1'."),
  },
  annotations: { readOnlyHint: true, idempotentHint: true, openWorldHint: false },
  handler: ({ id }) => {
    const project = findProject(id);
    if (!project) {
      return {
        content: [{ type: "text", text: `No demo project found with id "${id}".` }],
        isError: true,
      };
    }
    return {
      content: [{ type: "text", text: `${DEMO_NOTICE}\n${JSON.stringify(project, null, 2)}` }],
      structuredContent: { dataOrigin: "demo-fixture" as const, project },
    };
  },
});
