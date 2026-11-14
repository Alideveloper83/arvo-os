/**
 * The markdown subset Workspace replies are rendered with.
 *
 * Pure text-to-data: this module never emits markup. `StructuredResponse` maps
 * `Block[]`/`Token[]` onto React elements, which is why `<img onerror=...>` in a
 * reply survives here as an inert string instead of becoming live HTML — the
 * previous renderer assembled an HTML string and injected it straight into the
 * DOM.
 *
 * Deliberately small: paragraphs, `#`-`###` headings, bullet and numbered lists,
 * bold, inline code, fenced code with an info string. No emphasis grammar beyond
 * bold, no tables, no syntax highlighting (Feature 003 forbids a highlighter).
 */

export type Block =
  | { kind: "paragraph"; text: string }
  | { kind: "heading"; level: 1 | 2 | 3; text: string }
  | { kind: "list"; ordered: boolean; items: string[] }
  | { kind: "code"; language?: string; text: string };

export type Token = { kind: "text" | "bold" | "code" | "link"; text: string; href?: string };

const HEADING = /^(#{1,3})\s+(.+)$/;
const BULLET = /^[-*+]\s+(.+)$/;
const NUMBERED = /^\d+[.)]\s+(.+)$/;
const FENCE = /^\s*(`{3,})([^`]*)$/;
const FENCE_CLOSE = /^\s*`{3,}\s*$/;
const URL = /^https?:\/\/[^\s]+/i;
/** The link seam: only a scheme that cannot execute may reach an href. */
const SAFE_HREF = /^https?:\/\//i;
/** Trailing punctuation reads as prose, not as part of an address. */
const URL_TRAILER = /[.,;:!?)\]'"]+$/;

export function parseMarkdown(text: string): Block[] {
  const lines = (text ?? "").replace(/\r\n?/g, "\n").split("\n");
  const blocks: Block[] = [];
  let paragraph: string[] = [];
  let list: { ordered: boolean; items: string[] } | null = null;
  let fence: { language?: string; lines: string[] } | null = null;

  const endParagraph = () => {
    if (paragraph.length) blocks.push({ kind: "paragraph", text: paragraph.join(" ") });
    paragraph = [];
  };
  const endList = () => {
    if (list) blocks.push({ kind: "list", ordered: list.ordered, items: list.items });
    list = null;
  };
  const endBlocks = () => {
    endParagraph();
    endList();
  };

  for (const raw of lines) {
    if (fence) {
      // Inside a fence every line is content, verbatim: blank lines and leading
      // whitespace included, because that is what a copy-to-clipboard expects.
      if (FENCE_CLOSE.test(raw)) {
        blocks.push({ kind: "code", language: fence.language, text: fence.lines.join("\n") });
        fence = null;
      } else {
        fence.lines.push(raw);
      }
      continue;
    }

    const line = raw.trim();
    if (!line) {
      endBlocks();
      continue;
    }

    const open = FENCE.exec(line);
    if (open) {
      endBlocks();
      const info = open[2].trim().split(/\s+/)[0];
      fence = { language: info || undefined, lines: [] };
      continue;
    }

    const heading = HEADING.exec(line);
    if (heading) {
      endBlocks();
      blocks.push({ kind: "heading", level: heading[1].length as 1 | 2 | 3, text: heading[2] });
      continue;
    }

    const bullet = BULLET.exec(line);
    const numbered = bullet ? null : NUMBERED.exec(line);
    const item = bullet ?? numbered;
    if (item) {
      endParagraph();
      const ordered = !!numbered;
      // A change of list style is a change of meaning, so it starts a new list.
      if (!list || list.ordered !== ordered) endList();
      (list ??= { ordered, items: [] }).items.push(item[1]);
      continue;
    }

    endList();
    paragraph.push(line);
  }

  if (fence) blocks.push({ kind: "code", language: fence.language, text: fence.lines.join("\n") });
  endBlocks();
  return blocks;
}

/**
 * Inline tokens for one logical line. Code spans are matched before bold so that
 * `` `**a**` `` stays literal, and a lone backtick with no partner falls through
 * to plain text rather than swallowing the rest of the line.
 */
export function tokens(line: string): Token[] {
  const src = line ?? "";
  const out: Token[] = [];
  let plain = "";
  const flush = () => {
    if (plain) {
      out.push({ kind: "text", text: plain });
      plain = "";
    }
  };

  for (let i = 0; i < src.length;) {
    if (src[i] === "`") {
      const close = src.indexOf("`", i + 1);
      if (close > i) {
        flush();
        out.push({ kind: "code", text: src.slice(i + 1, close) });
        i = close + 1;
        continue;
      }
    }
    if (src[i] === "*" && src[i + 1] === "*") {
      const close = src.indexOf("**", i + 2);
      if (close > i + 1 && src.slice(i + 2, close).trim()) {
        flush();
        out.push({ kind: "bold", text: src.slice(i + 2, close) });
        i = close + 2;
        continue;
      }
    }
    if (src[i] === "h" || src[i] === "H") {
      const match = URL.exec(src.slice(i));
      if (match && SAFE_HREF.test(match[0])) {
        const trailer = URL_TRAILER.exec(match[0]);
        const href = trailer ? match[0].slice(0, -trailer[0].length) : match[0];
        flush();
        // An address with no scheme to fake is both the label and the target.
        out.push({ kind: "link", text: href, href });
        if (trailer) out.push({ kind: "text", text: trailer[0] });
        i += match[0].length;
        continue;
      }
    }
    plain += src[i];
    i += 1;
  }
  flush();
  return out;
}
