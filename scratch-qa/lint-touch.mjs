// Scratch validator: for every modified source file, list eslint messages and
// flag any whose line falls inside a range this working tree added or changed.
// A violation on an untouched line is pre-existing; one on a touched line is mine.
import { execFileSync } from "node:child_process";

const ESLINT = "node_modules/eslint/bin/eslint.js";

const files = process.argv.slice(2);
const sh = (args) => execFileSync("git", args, { encoding: "utf8", maxBuffer: 1 << 26 });

function touchedLines(file) {
  const diff = sh(["diff", "-U0", "HEAD", "--", file]);
  const set = new Set();
  for (const line of diff.split("\n")) {
    const m = /^@@ -\S+ \+(\d+)(?:,(\d+))? @@/.exec(line);
    if (!m) continue;
    const start = Number(m[1]);
    const count = m[2] == null ? 1 : Number(m[2]);
    for (let i = start; i < start + count; i++) set.add(i);
  }
  return set;
}

// eslint exits non-zero whenever it has messages, which execFileSync reports as
// a thrown error — the JSON payload is still on stdout.
let raw = "";
try {
  raw = execFileSync(process.execPath, [ESLINT, "--format", "json", ...files], {
    encoding: "utf8",
    maxBuffer: 1 << 26,
    stdio: ["ignore", "pipe", "pipe"],
  });
} catch (err) {
  raw = err.stdout ?? "";
}
if (!raw.trim().startsWith("[")) {
  console.error("eslint did not emit JSON:", raw.slice(0, 500));
  process.exit(1);
}
const json = JSON.parse(raw);

let totalMine = 0;
for (const entry of json) {
  const rel = entry.filePath.replace(/^C:\\Users\\X-CODEMON\\Desktop\\X\\arvo-os\\/, "").replace(/\\/g, "/");
  if (!files.includes(rel)) continue;
  const touched = touchedLines(rel);
  const mine = entry.messages.filter((m) => touched.has(m.line));
  totalMine += mine.length;
  console.log(
    `${rel}: ${entry.messages.length} message(s), ${mine.length} on touched line(s)`,
  );
  for (const m of entry.messages) {
    if (mine.includes(m)) console.log(`   MINE  ${m.line}:${m.column} ${m.ruleId} — ${m.message.slice(0, 120)}`);
  }
}
console.log(`\nviolations on lines this pass touched: ${totalMine}`);
