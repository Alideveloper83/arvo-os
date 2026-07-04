import { defineMcp } from "@lovable.dev/mcp-js";
import listProjectsTool from "./tools/list-projects";
import getProjectTool from "./tools/get-project";
import createNoteTool from "./tools/create-note";

export default defineMcp({
  name: "arvo-mcp",
  title: "Arvo",
  version: "0.1.0",
  instructions:
    "Arvo is a personal AI operating system for solo builders. Use `list_projects` and `get_project` to read the user's projects, stages, and current tasks. Use `create_note` to capture ideas into the inbox.",
  tools: [listProjectsTool, getProjectTool, createNoteTool],
});
