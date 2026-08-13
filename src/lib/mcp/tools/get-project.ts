import { defineTool } from "@lovable.dev/mcp-js";
import { z } from "zod";
import { initialProjects } from "@/domains/projects";

export default defineTool({
  name: "get_project",
  title: "Get project",
  description: "Fetch full details for a single project by its ID.",
  inputSchema: {
    id: z.string().min(1).describe("Project ID, e.g. 'p1'."),
  },
  annotations: { readOnlyHint: true, idempotentHint: true, openWorldHint: false },
  handler: ({ id }) => {
    const project = initialProjects.find((p) => p.id === id);
    if (!project) {
      return {
        content: [{ type: "text", text: `No project found with id "${id}".` }],
        isError: true,
      };
    }
    return {
      content: [{ type: "text", text: JSON.stringify(project, null, 2) }],
      structuredContent: { project },
    };
  },
});
