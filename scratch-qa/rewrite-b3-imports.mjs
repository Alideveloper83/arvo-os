// One-off Group B rewrite (suite M M2a/M2c/M2d): replace cross-domain leaf
// module specifiers with the owning domain's barrel. Import-path only — no
// symbol changes, no behaviour changes. Read models and the MCP tools keep
// their leaf imports (they are the seam / server-side, see docs/architecture.md).
import { readFileSync, writeFileSync, readdirSync, statSync } from "node:fs";

const SWAPS = [
  ["@/domains/projects/hooks/useProjects", "@/domains/projects"],
  ["@/domains/projects/hooks/useProjectRegistry", "@/domains/projects"],
  ["@/domains/projects/state/project-store", "@/domains/projects"],
  ["@/domains/projects/state/project-registry", "@/domains/projects"],
  ["@/domains/projects/types/project.types", "@/domains/projects"],
  ["@/domains/workspace/state/conversation-store", "@/domains/workspace"],
  ["@/domains/memory/components/MemoryHub", "@/domains/memory"],
];

const walk = (dir) => readdirSync(dir).flatMap((name) => {
  const p = `${dir}/${name}`;
  return statSync(p).isDirectory() ? walk(p) : (/\.tsx?$/.test(p) ? [p] : []);
});

const files = ["src/domains", "src/app/layouts", "src/app/command-palette", "src/routes"]
  .flatMap(walk)
  .filter((p) => !p.startsWith("src/domains/projects/"))
  .filter((p) => !p.includes("/read-models/"));

const touched = [];
for (const p of files) {
  // git ls-files also lists paths deleted (unstaged) in the working tree.
  let src;
  try { src = readFileSync(p, "utf8"); } catch { continue; }
  let out = src;
  for (const [from, to] of SWAPS) {
    out = out.replaceAll(`from "${from}"`, `from "${to}"`);
  }
  // ContextPanel only needs the Agent type, which the agents barrel exports.
  if (p.endsWith("workspace/components/ContextPanel.tsx")) {
    out = out.replace(`from "@/domains/agents/types/agent.types"`, `from "@/domains/agents"`);
  }
  if (out !== src) { writeFileSync(p, out); touched.push(p); }
}
console.log(`rewrote ${touched.length} files`);
for (const t of touched) console.log("  " + t);
