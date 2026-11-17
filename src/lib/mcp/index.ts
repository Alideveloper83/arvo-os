import { defineMcp } from "@lovable.dev/mcp-js";
import createNoteTool from "./tools/create-note";

export default defineMcp({
  name: "arvo-mcp",
  title: "Arvo",
  version: "0.1.0",
  instructions:
    "Arvo is a personal AI operating system for solo builders. Browser-local projects are not available through this server endpoint. Note creation is unavailable until a persistent backend is connected.",
  tools: [createNoteTool],
});
