// Throwaway: prove every page-evaluated expression in a suite file parses as JS.
import fs from "node:fs";

const file = process.argv[2];
const from = Number(process.argv[3] || 1);
const to = Number(process.argv[4] || 0) || fs.readFileSync(file, "utf8").split(/\r?\n/).length;

const src = fs.readFileSync(file, "utf8");
const lines = src.split(/\r?\n/);
const range = lines.slice(from - 1, to).join("\n");

const BS = String.fromCharCode(92);
const BT = String.fromCharCode(96);

const literals = [];
let idx = 0;
for (;;) {
  const i = range.indexOf(BT, idx);
  if (i < 0) break;
  let j = i + 1;
  let depth = 0;
  while (j < range.length) {
    const c = range[j];
    if (c === BS) {
      j += 2;
      continue;
    }
    if (c === "$" && range[j + 1] === "{") {
      depth++;
      j += 2;
      continue;
    }
    if (depth > 0 && c === "}") {
      depth--;
      j++;
      continue;
    }
    if (depth === 0 && c === BT) break;
    j++;
  }
  literals.push({ body: range.slice(i + 1, j), line: range.slice(0, i).split(/\r?\n/).length + from - 1 });
  idx = j + 1;
}

let bad = 0;
for (const { body, line } of literals) {
  const code = body.split("${}").join("").replace(/\$\{[^{}]*\}/g, "__X__").replace(/\\\$"/g, "$");
  if (!/^\s*\(\(\)/.test(code)) continue;
  try {
    new Function("return (" + code + ")");
  } catch (e) {
    bad++;
    console.log(`UNPARSEABLE near line ${line}: ${code.slice(0, 150)}`);
    console.log(`  -> ${e.message}`);
  }
}
console.log(`checked ${literals.length} template literals in ${file}:${from}-${to}, unparseable: ${bad}`);
process.exit(bad ? 1 : 0);
