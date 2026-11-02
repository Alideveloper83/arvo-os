import { defineMcp } from "@lovable.dev/mcp-js";
import listProjectsTool from "./tools/list-projects";
import getProjectTool from "./tools/get-project";
import createNoteTool from "./tools/create-note";

export default defineMcp({
  name: "arvo-mcp",
  title: "Arvo",
  version: "0.1.0",
  instructions:
    "Arvo is a personal AI operating system for solo builders. `list_projects` and `get_project` return bundled demo fixtures — the server cannot read the user's browser-local data. `create_note` is unavailable in this build and always reports failure.",
  tools: [listProjectsTool, getProjectTool, createNoteTool],
});
