// Scratch validator: compare eslint/prettier message counts for every modified
// source file against its own HEAD version, materialised side by side under
// _lintbase/. Nothing in the working tree is touched; HEAD content is only read.
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";

const ROOT = process.cwd();
const ESLINT = "node_modules/eslint/bin/eslint.js";
const BASE_DIR = "_lintbase";

const sh = (args) => execFileSync("git", args, { encoding: "utf8", maxBuffer: 1 << 26 });

function runEslint(paths, label) {
  if (!paths.length) return [];
  let raw = "";
  try {
    raw = execFileSync(process.execPath, [ESLINT, "--format", "json", ...paths], {
      encoding: "utf8",
      maxBuffer: 1 << 26,
      stdio: ["ignore", "pipe", "pipe"],
    });
  } catch (err) {
    raw = err.stdout ?? "";
    if (!String(raw).trim().startsWith("[")) {
      console.error(`[${label}] eslint produced no JSON. stderr: ${String(err.stderr).slice(0, 300)}`);
    }
  }
  if (!String(raw).trim().startsWith("[")) return [];
  return JSON.parse(raw);
}

const relKey = (filePath) => {
  let rel = filePath.slice(ROOT.length + 1).replace(/\\/g, "/");
  if (rel.startsWith(`${BASE_DIR}/`)) rel = rel.slice(BASE_DIR.length + 1);
  return rel;
};

const countBy = (entries) => new Map(entries.map((e) => [relKey(e.filePath), e.messages.length]));

const status = sh(["diff", "HEAD", "--name-status", "--", "src"])
  .split("\n")
  .filter(Boolean)
  .map((line) => {
    const [code, ...rest] = line.split("\t");
    return { code: code[0], file: rest[rest.length - 1] };
  })
  .filter((e) => e.file.endsWith(".ts") || e.file.endsWith(".tsx"));

const present = status.filter((e) => existsSync(join(ROOT, e.file)));
const deleted = status.filter((e) => !existsSync(join(ROOT, e.file)));

rmSync(join(ROOT, BASE_DIR), { recursive: true, force: true });
const copies = [];
for (const { file } of present) {
  let text;
  try {
    text = sh(["show", `HEAD:${file}`]);
  } catch {
    continue; // untracked in this pass: it has no HEAD version to compare with
  }
  const dest = join(ROOT, BASE_DIR, file);
  mkdirSync(dirname(dest), { recursive: true });
  writeFileSync(dest, text, "binary");
  copies.push(join(BASE_DIR, file));
}

const before = countBy(runEslint(copies, "HEAD copies"));
const after = countBy(runEslint(present.map((e) => e.file), "working tree"));
rmSync(join(ROOT, BASE_DIR), { recursive: true, force: true });

let worse = 0;
let better = 0;
const rows = [];
for (const { code, file } of present) {
  const b = before.get(file);
  const a = after.get(file);
  if (b == null || a == null) {
    rows.push(`${file.padEnd(46)} ??    ${a ?? "??"}  (no HEAD baseline)`);
    continue;
  }
  if (a > b) worse += a - b;
  if (a < b) better += b - a;
  rows.push(
    `${file.padEnd(46)} ${String(b).padStart(3)} ${String(a).padStart(4)}  ${code}${a > b ? "  <-- NEW" : a < b ? "  (fewer)" : ""}`,
  );
}
console.log("file                                            HEAD  now");
for (const row of rows) console.log(row);
for (const { file } of deleted) console.log(`${file.padEnd(46)} deleted in this pass`);
console.log(`\nnet change on files with a HEAD baseline: +${worse} -${better}`);
