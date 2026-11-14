// Unit — markdown subset renderer for Workspace replies (Feature 003).
//
// The criteria this suite pins: paragraphs, headings, bold, lists, inline code
// and fenced code that records its info string as `language`. The renderer maps
// tokens to React elements, so the contract that matters is that *nothing here
// produces markup* — `<img src=x onerror=...>` must come back as inert text,
// which is the XSS guard the audit could not fuzz through the DOM.
//
// Node strips the types from the .ts module on plain `import`, so this needs no
// test runner and no dependency; the module under test must stay browser-free
// (no imports, no `@/` alias, no DOM).
import { parseMarkdown, tokens } from "../src/domains/workspace/utils/markdown.ts";

const results = [];
const ok = (id, cond, detail = "") => { results.push([id, !!cond, String(detail ?? "").slice(0, 240)]); return !!cond; };
const eq = (id, actual, expected) =>
  ok(id, JSON.stringify(actual) === JSON.stringify(expected), `got ${JSON.stringify(actual)} want ${JSON.stringify(expected)}`);

// -- paragraph grouping -------------------------------------------------------
eq("M1a consecutive lines group into one paragraph", parseMarkdown("one\ntwo"), [{ kind: "paragraph", text: "one two" }]);
eq("M1b a blank line splits paragraphs", parseMarkdown("a\n\nb"), [
  { kind: "paragraph", text: "a" }, { kind: "paragraph", text: "b" },
]);
eq("M1c repeated blank lines collapse", parseMarkdown("a\n\n\n\nb").length, 2);
eq("M1d a whitespace-only line counts as blank", parseMarkdown("a\n   \nb").length, 2);
eq("M1e empty input yields no blocks", parseMarkdown(""), []);
eq("M1f whitespace-only input yields no blocks", parseMarkdown("  \n\t\n"), []);

// -- headings -----------------------------------------------------------------
eq("M2a h1", parseMarkdown("# Title"), [{ kind: "heading", level: 1, text: "Title" }]);
eq("M2b h2", parseMarkdown("## Sub"), [{ kind: "heading", level: 2, text: "Sub" }]);
eq("M2c h3", parseMarkdown("### Deep"), [{ kind: "heading", level: 3, text: "Deep" }]);
eq("M2d h4 is out of subset and stays a paragraph", parseMarkdown("#### four"), [{ kind: "paragraph", text: "#### four" }]);
eq("M2e hash without a space is not a heading", parseMarkdown("#NoSpace"), [{ kind: "paragraph", text: "#NoSpace" }]);

// -- lists --------------------------------------------------------------------
eq("M3a bullets group into one unordered list", parseMarkdown("- a\n- b"), [{ kind: "list", ordered: false, items: ["a", "b"] }]);
eq("M3b numbered lines group as ordered", parseMarkdown("1. a\n2. b"), [{ kind: "list", ordered: true, items: ["a", "b"] }]);
eq("M3c star and plus are unordered too", parseMarkdown("* a\n+ b"), [{ kind: "list", ordered: false, items: ["a", "b"] }]);
eq("M3d switching kind splits the list", parseMarkdown("- a\n1. b"), [
  { kind: "list", ordered: false, items: ["a"] }, { kind: "list", ordered: true, items: ["b"] },
]);
eq("M3e a blank line splits two lists", parseMarkdown("- a\n\n- b").length, 2);
eq("M3f a bullet right after prose still starts a list", parseMarkdown("para\n- a"), [
  { kind: "paragraph", text: "para" }, { kind: "list", ordered: false, items: ["a"] },
]);
eq("M3g items keep their inline markup for the tokeniser", parseMarkdown("- **a** and `b`"), [
  { kind: "list", ordered: false, items: ["**a** and `b`"] },
]);
eq("M3h a bare number without a delimiter is prose", parseMarkdown("2024 was loud"), [{ kind: "paragraph", text: "2024 was loud" }]);

// -- fenced code --------------------------------------------------------------
eq("M4a info string becomes the language", parseMarkdown("```ts\nconst a = 1;\n```"), [
  { kind: "code", language: "ts", text: "const a = 1;" },
]);
eq("M4b inner text is exact, indentation and blank lines included", parseMarkdown("```\n  x\n\n  y\n```"), [
  { kind: "code", text: "  x\n\n  y" },
]);
eq("M4c an unclosed fence still renders as code", parseMarkdown("```\na"), [{ kind: "code", text: "a" }]);
eq("M4d fence padding around the info string is trimmed", parseMarkdown("```  ts  \nc\n```"), [
  { kind: "code", language: "ts", text: "c" },
]);
eq("M4e extra info after the language is ignored", parseMarkdown("```ts title=x\nc\n```"), [
  { kind: "code", language: "ts", text: "c" },
]);
eq("M4f code content is never tokenised", parseMarkdown("```\n**not bold** and `x`\n```"), [
  { kind: "code", text: "**not bold** and `x`" },
]);
eq("M4g prose resumes after a closed fence", parseMarkdown("```\nc\n```\nafter"), [
  { kind: "code", text: "c" }, { kind: "paragraph", text: "after" },
]);

// -- the shape a real reply has ----------------------------------------------
eq("M5a a canned reply parses as prose, an ordered list, prose", parseMarkdown(
  "Got it. Here's how I'd approach this:\n\n1. Clarify the goal and constraints\n2. Break it into 3–5 milestones\n3. Identify the first concrete action\n\nWant me to expand any of these?"), [
  { kind: "paragraph", text: "Got it. Here's how I'd approach this:" },
  { kind: "list", ordered: true, items: ["Clarify the goal and constraints", "Break it into 3–5 milestones", "Identify the first concrete action"] },
  { kind: "paragraph", text: "Want me to expand any of these?" },
]);

// -- inline tokens ------------------------------------------------------------
eq("T1a bold", tokens("**bold**"), [{ kind: "bold", text: "bold" }]);
eq("T1b bold inside a sentence keeps the surrounding text", tokens("a **b** c"), [
  { kind: "text", text: "a " }, { kind: "bold", text: "b" }, { kind: "text", text: " c" },
]);
eq("T1c inline code", tokens("use `npm run dev` now"), [
  { kind: "text", text: "use " }, { kind: "code", text: "npm run dev" }, { kind: "text", text: " now" },
]);
eq("T1d a code span beats bold inside it", tokens("`**a**`"), [{ kind: "code", text: "**a**" }]);
eq("T1e a bare url becomes a link", tokens("see https://arvo.dev/docs for more"), [
  { kind: "text", text: "see " }, { kind: "link", text: "https://arvo.dev/docs", href: "https://arvo.dev/docs" }, { kind: "text", text: " for more" },
]);
eq("T1f trailing punctuation is not swallowed into the url", tokens("read https://x.y."), [
  { kind: "text", text: "read " }, { kind: "link", text: "https://x.y", href: "https://x.y" }, { kind: "text", text: "." },
]);
eq("T1g plain text is one verbatim token", tokens("plain text  with  space"), [{ kind: "text", text: "plain text  with  space" }]);
eq("T1h html survives as inert text", tokens("<img src=x onerror=alert(1)>"), [
  { kind: "text", text: "<img src=x onerror=alert(1)>" },
]);
eq("T1i an unterminated bold stays literal", tokens("**bold"), [{ kind: "text", text: "**bold" }]);
eq("T1j an unbalanced backtick stays literal", tokens("a ` b"), [{ kind: "text", text: "a ` b" }]);
eq("T1k empty line yields no tokens", tokens(""), []);
eq("T1l a javascript: url is never a link", tokens("click javascript:alert(1) now").filter((t) => t.kind === "link"), []);
eq("T1m code spans are scanned before bold, so order is left to right", tokens("`a` **b** `c`"), [
  { kind: "code", text: "a" }, { kind: "text", text: " " }, { kind: "bold", text: "b" }, { kind: "text", text: " " }, { kind: "code", text: "c" },
]);

// -- report -------------------------------------------------------------------
const pass = results.filter(([, p]) => p).length;
for (const [id, p, detail] of results) console.log(`${p ? "PASS" : "FAIL"}  ${id}${p ? "" : "  -> " + detail}`);
console.log(`\n${pass}/${results.length} assertions passed`);
process.exit(pass === results.length ? 0 : 1);
