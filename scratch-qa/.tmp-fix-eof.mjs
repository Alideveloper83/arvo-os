import fs from "node:fs";

const p = "src/domains/workspace/data/workspace.mock.ts";
const s = fs.readFileSync(p, "utf8");
const eol = s.includes("\r\n") ? "\r\n" : "\n";
const next = s.replace(/(?:\r?\n)+$/, eol);
fs.writeFileSync(p, next);
console.log("eol", JSON.stringify(eol), "end", JSON.stringify(next.slice(-8)), "len", s.length, "->", next.length);
