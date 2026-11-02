// Suite M — FINAL CORE COMPLETION SPRINT, Group B (architecture).
// Static source audit: no browser, no dev server, no shared Chrome. Every
// assertion reads the real files, so it fails the moment the invariant breaks
// again — the same way the live suites protect behaviour.
//   M1 (#149) persistence stays the only localStorage site and storage-keys.ts
//      the only place holding a key literal. The pre-hydration boot script in
//      __root.tsx used to hardcode 'xos-theme' / 'arvo:settings:reduceMotion'.
//   M2 (#150) import boundaries. A domain reaches another domain through its
//      barrel or the app read-model seam — never a leaf path. App chrome, the
//      routes and the server-side `src/lib` surface import domains through the
//      barrel too. The three composite registry modules are the one documented
//      exception (they build the unified record out of every entity type, and
//      routing them through those barrels would recreate the cycles the leaf
//      imports avoid).
//   M3 (#151) routes stay wrappers: an `_app.*` route file carries the route
//      definition and its metadata, not a section router or a JSX tree.
//   M4 (#152) `npm run lint` measures source, not build output, and prettier
//      does not fight the checkout's line endings.
//   M5 (#153) interactions do not claim results they cannot produce: only the
//      clipboard util touches the clipboard API (so no caller can report a write
//      it never awaited), a card may not offer an action its grid does not
//      handle, the sample screens may not render a button with no handler, and
//      the strings that announced work this build cannot do stay gone.
import { readFileSync, readdirSync, statSync } from "node:fs";
import { dirname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";

// Anchored to the file, not the shell's cwd, so it runs from either directory.
const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const SRC = join(ROOT, "src");
const results = [];
const ok = (id, cond, detail = "") => { results.push([id, !!cond, detail]); return !!cond; };

const walk = (dir) => readdirSync(dir).flatMap((name) => {
  const p = join(dir, name);
  return statSync(p).isDirectory() ? walk(p) : (/\.(ts|tsx)$/.test(p) ? [p] : []);
});
const files = walk(SRC);
const rel = (p) => relative(ROOT, p).replace(/\\/g, "/");
const read = (p) => readFileSync(p, "utf8");

// Comments are prose, not code: strip them before looking for storage access
// or key literals so a docstring naming `arvo:project-registry` is not a hit.
const code = (src) => src
  .replace(/\/\*[\s\S]*?\*\//g, " ")
  .replace(/(^|[^:])\/\/[^\n]*/g, "$1 ");

const STORAGE_RE = /\b(localStorage|sessionStorage)\s*\.\s*(getItem|setItem|removeItem|clear|key)\b/;
const KEY_LITERAL_RE = /["'`](arvo[:.][A-Za-z0-9:_-]+|xos-theme)["'`]/;

// --- M1 — persistence seam is the only storage site, keys file the only literal
const storageSites = files
  .filter((f) => !rel(f).startsWith("src/infrastructure/persistence/"))
  .filter((f) => STORAGE_RE.test(code(read(f))));
ok("M1a no storage access outside infrastructure/persistence",
  storageSites.length === 0, storageSites.map(rel).join(", "));

const persistenceFiles = files.filter((f) => rel(f).startsWith("src/infrastructure/persistence/"));
const keySites = files
  .filter((f) => !persistenceFiles.includes(f))
  .filter((f) => KEY_LITERAL_RE.test(code(read(f))));
ok("M1b no storage-key literal outside the key registry",
  keySites.length === 0,
  keySites.map((f) => {
    const line = code(read(f)).split("\n").find((l) => KEY_LITERAL_RE.test(l)) || "";
    return `${rel(f)}: ${line.trim().slice(0, 90)}`;
  }).join(" | "));

// The head still has to paint the stored theme before React exists. That script
// now lives in the persistence layer and the route only injects it, so neither
// the storage call nor its keys escape their owner.
const boot = read(join(SRC, "routes", "__root.tsx"));
ok("M1c the route injects the persistence-owned boot script",
  /__html:\s*THEME_BOOT_SCRIPT\b/.test(boot)
    && !STORAGE_RE.test(code(boot).replace(/__html:[^}]+/g, " "))
    && /from "@\/infrastructure\/persistence"/.test(boot),
  (boot.split("\n").find((l) => l.includes("__html")) || "no __html").trim().slice(0, 100));

const bootSrc = read(join(SRC, "infrastructure", "persistence", "boot-script.ts"));
ok("M1d the boot script still applies theme and reduce-motion from the registry",
  /storageKeys\.theme/.test(bootSrc)
    && /storageKeys\.settings\.reduceMotion/.test(bootSrc)
    && /classList\.toggle\("dark"/.test(bootSrc)
    && /classList\.toggle\("reduce-motion"/.test(bootSrc),
  bootSrc.split("\n").filter((l) => /localStorage/.test(l)).join(" ~ ").slice(0, 140));

// --- M2 — import boundaries
const barrelImport = /from\s+["']@\/domains\/([a-z]+)["']/;
const deepImport = /from\s+["']@\/domains\/([a-z]+)\/([^"']+)["']/g;
const domains = readdirSync(SRC + "/domains").filter((d) =>
  statSync(join(SRC, "domains", d)).isDirectory());

// The composite registry modules are allowed to read another domain's leaf
// modules; nothing else in a domain may.
const COMPOSITE = [
  "src/domains/projects/state/project-registry.ts",
  "src/domains/projects/state/project-signals.ts",
  "src/domains/projects/hooks/useProjectRegistry.ts",
];

const domainDeep = [];
for (const f of files) {
  const r = rel(f);
  if (!r.startsWith("src/domains/")) continue;
  const self = r.split("/")[2];
  const src = code(read(f));
  for (const m of src.matchAll(deepImport)) {
    if (m[1] === self) continue;
    if (!domains.includes(m[1])) continue;
    if (COMPOSITE.includes(r)) continue;
    domainDeep.push(`${r} -> @/domains/${m[1]}/${m[2]}`);
  }
}
ok("M2a no domain reaches another domain's internals",
  domainDeep.length === 0, domainDeep.join(" | "));

// Registry-composite exception is exactly as wide as documented: entity leaf
// modules only (types / seeds / normaliser), never a component or a screen.
const compositeLeaks = COMPOSITE.flatMap((r) => {
  const src = code(read(join(ROOT, r)));
  return [...src.matchAll(deepImport)]
    .map((m) => m[2])
    .filter((p) => !/^(types|data)\//.test(p) && p !== "state/memory-store")
    .map((p) => `${r} -> ${p}`);
});
ok("M2b the composite exception stays limited to entity types and seeds",
  compositeLeaks.length === 0, compositeLeaks.join(" | "));

// App chrome composes through barrels and read models; the read models are the
// seam that owns leaf-store access.
const chrome = files.filter((f) => {
  const r = rel(f);
  return r.startsWith("src/app/layouts/") || r.startsWith("src/app/command-palette/");
});
const chromeDeep = chrome.flatMap((f) =>
  [...code(read(f)).matchAll(deepImport)].map((m) => `${rel(f)} -> @/domains/${m[1]}/${m[2]}`));
ok("M2c app chrome imports domains only through their barrels",
  chromeDeep.length === 0, chromeDeep.join(" | "));

// Routes import domain screens through the barrel, never a leaf component.
const routeDeep = files
  .filter((f) => rel(f).startsWith("src/routes/"))
  .flatMap((f) => [...code(read(f)).matchAll(deepImport)]
    .map((m) => `${rel(f)} -> @/domains/${m[1]}/${m[2]}`));
ok("M2d route files import domains through the barrel",
  routeDeep.length === 0, routeDeep.join(" | "));

// A domain must not import the app layer outside the read-model seam.
const domainApp = files
  .filter((f) => rel(f).startsWith("src/domains/"))
  .flatMap((f) => [...read(f).matchAll(/from\s+["']@\/app\/(?!read-models)([^"']+)["']/g)]
    .map((m) => `${rel(f)} -> @/app/${m[1]}`));
ok("M2e no domain imports the app layer except via read models",
  domainApp.length === 0, domainApp.join(" | "));

// The server-side surface (MCP tool handlers) is a consumer like any other: it
// reaches a domain through the barrel, never a leaf store module.
const libDeep = files
  .filter((f) => rel(f).startsWith("src/lib/"))
  .flatMap((f) => [...code(read(f)).matchAll(deepImport)]
    .map((m) => `${rel(f)} -> @/domains/${m[1]}/${m[2]}`));
ok("M2f src/lib imports domains through the barrel",
  libDeep.length === 0, libDeep.join(" | "));

// --- M3 — routes stay wrappers
const appRoutes = files
  .filter((f) => /^src\/routes\/_app[^/]*\.tsx$/.test(rel(f)))
  .filter((f) => !rel(f).endsWith("__root.tsx"));
const fatRoutes = appRoutes
  .map((f) => [rel(f), read(f).split("\n").length])
  .filter(([, n]) => n > 30);
ok("M3a every _app route file stays a thin wrapper (<=30 lines)",
  fatRoutes.length === 0, fatRoutes.map(([f, n]) => `${f}=${n}`).join(", "));

const sectionRoute = read(join(SRC, "routes", "_app.projects_.$id.$section.tsx"));
ok("M3b the project section router lives outside the route file",
  !/section === "workspace"/.test(sectionRoute)
    && /@\/app\/layouts/.test(sectionRoute),
  `inline branches=${(sectionRoute.match(/section === "/g) || []).length}`);

// --- M4 — lint measures the source tree
const eslintCfg = read(join(ROOT, "eslint.config.js"));
const ignoreBlock = (eslintCfg.match(/ignores:\s*\[[\s\S]*?\]/) || [""])[0];
const missingIgnores = [".vercel", ".tanstack", ".nitro"].filter((p) => !ignoreBlock.includes(p));
ok("M4a build output is excluded from eslint", missingIgnores.length === 0,
  `missing=${missingIgnores.join(",")} block=${ignoreBlock.replace(/\s+/g, " ").slice(0, 120)}`);

const prettierCfg = JSON.parse(read(join(ROOT, ".prettierrc")));
ok("M4b prettier respects the checkout's line endings",
  prettierCfg.endOfLine === "auto", `endOfLine=${prettierCfg.endOfLine}`);

// --- M5 — #153/C1: no interaction claims a result it cannot produce
// The clipboard resolves asynchronously, so a caller that fires it and toasts
// anyway reports a write it never observed. Only the shared util may touch it.
const clipSites = files
  .filter((f) => rel(f) !== "src/shared/utils/clipboard.ts")
  .filter((f) => /navigator\.\s*clipboard/.test(code(read(f))));
ok("M5a only the clipboard util touches the clipboard API",
  clipSites.length === 0, clipSites.map(rel).join(", "));

// A card that renders an action its consumer ignores is a dead menu entry.
const gridSrc = code(read(join(SRC, "domains", "builder", "components", "ArtifactGrid.tsx")));
const cardSrc = code(read(join(SRC, "domains", "builder", "components", "ArtifactCard.tsx")));
const gridHandles = new Set([...gridSrc.matchAll(/action\s*===\s*"([^"]+)"/g)].map((m) => m[1]));
const cardOffers = [...new Set([...cardSrc.matchAll(/onAction\?\.\("([^"]+)"\)/g)].map((m) => m[1]))];
const unhandled = cardOffers.filter((a) => !gridHandles.has(a));
ok("M5b the artifact card offers only actions the grid handles",
  cardOffers.length > 0 && gridHandles.size > 0 && unhandled.length === 0,
  `handled=${[...gridHandles].join(",")} unhandled=${unhandled.join(",")}`);

// Sample screens declare themselves fixed; a control that goes nowhere contradicts
// that copy, so any button they keep must be disabled or carry a handler.
const sampleScreens = files.filter((f) => /^(src\/domains\/(skills|assistant)\/components\/)/.test(rel(f)));
const handlerless = sampleScreens.flatMap((f) => {
  const lines = read(f).split("\n");
  const hits = [];
  lines.forEach((line, i) => {
    if (!/<(Button|button)\b/.test(line)) return;
    const tag = lines.slice(i, i + 3).join(" ");
    if (!/onClick|disabled/.test(tag)) hits.push(`${rel(f)}:${i + 1}`);
  });
  return hits;
});
ok("M5c the sample screens render no control without a handler",
  handlerless.length === 0, handlerless.join(", "));

// Completions this build cannot perform, whatever surface announces them.
const FALSE_CLAIMS = ["Deployment queued", "PRD exported", "Upload dialog opening",
  "Workspace created", "Export queued as", "Verification email sent",
  "We sent a verification link", "Check your email to verify", "We sent a reset link"];
const claimHits = files.flatMap((f) => {
  const src = code(read(f));
  return FALSE_CLAIMS.filter((c) => src.includes(c)).map((c) => `${rel(f)}: ${c}`);
});
ok("M5d no source announces work this build cannot do",
  claimHits.length === 0, claimHits.join(" | "));

// --- report
const failed = results.filter(([, pass]) => !pass);
for (const [id, pass, detail] of results) {
  console.log(`${pass ? "PASS" : "FAIL"} ${id}${!pass && detail ? ` — ${detail}` : ""}`);
}
console.log(`SUITE-M: ${results.length - failed.length}/${results.length} pass`);
// No browser session to close; exit non-zero on any failure.
process.exit(failed.length ? 1 : 0);
