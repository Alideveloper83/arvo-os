import { useMemo, type ReactNode } from "react";
import { Copy } from "lucide-react";
import { copyText } from "@/shared/utils/clipboard";
import { parseMarkdown, tokens, type Block, type Token } from "../utils/markdown";

const HEADING_CLASS: Record<1 | 2 | 3, string> = {
  1: "text-sm font-semibold text-foreground",
  2: "text-[13px] font-semibold text-foreground/90",
  3: "text-xs font-medium uppercase tracking-widest text-muted-foreground",
};

const BODY = "text-[13.5px] leading-relaxed";

function TokenView({ token }: { token: Token }) {
  if (token.kind === "bold")
    return <strong className="font-medium text-foreground">{token.text}</strong>;
  if (token.kind === "code")
    return (
      <code className="rounded bg-muted/60 px-1 py-0.5 font-mono text-[12px]">{token.text}</code>
    );
  if (token.kind === "link")
    return (
      <a
        href={token.href}
        target="_blank"
        rel="noopener noreferrer"
        className="underline underline-offset-2 decoration-border hover:decoration-foreground"
      >
        {token.text}
      </a>
    );
  return <>{token.text}</>;
}

function Inline({ line }: { line: string }) {
  return (
    <>
      {tokens(line).map((token, i) => (
        <TokenView key={i} token={token} />
      ))}
    </>
  );
}

function CodeBlock({ block }: { block: Extract<Block, { kind: "code" }> }) {
  return (
    <figure className="overflow-hidden rounded-lg border border-border bg-muted/40">
      <figcaption className="flex items-center justify-between gap-2 border-b border-border/60 px-3 py-1.5">
        <span className="font-mono text-[10px] uppercase tracking-widest text-muted-foreground">
          {block.language ?? "code"}
        </span>
        <button
          type="button"
          onClick={() => {
            void copyText(block.text, "Code copied");
          }}
          className="flex items-center gap-1.5 rounded px-1.5 py-0.5 text-[10px] text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
        >
          <Copy className="h-3 w-3" />
          Copy code
        </button>
      </figcaption>
      <pre className="overflow-x-auto p-3 text-[12px] leading-relaxed">
        <code className="whitespace-pre font-mono">{block.text}</code>
      </pre>
    </figure>
  );
}

function ListView({ block }: { block: Extract<Block, { kind: "list" }> }) {
  return (
    <ul className="space-y-1.5">
      {block.items.map((item, i) => (
        <li key={i} className="flex gap-2.5">
          {block.ordered ? (
            <span className="mt-[2px] grid h-4 w-4 shrink-0 place-items-center rounded-full bg-primary/10 font-mono text-[10px] text-primary">
              {i + 1}
            </span>
          ) : (
            <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-primary/70" />
          )}
          <span className={`min-w-0 flex-1 ${BODY}`}>
            <Inline line={item} />
          </span>
        </li>
      ))}
    </ul>
  );
}

function BlockView({ block }: { block: Block }): ReactNode {
  if (block.kind === "heading")
    return <h4 className={`pt-1 ${HEADING_CLASS[block.level]}`}>{block.text}</h4>;
  if (block.kind === "code") return <CodeBlock block={block} />;
  if (block.kind === "list") return <ListView block={block} />;
  return (
    <p className={BODY}>
      <Inline line={block.text} />
    </p>
  );
}

export function StructuredResponse({ text }: { text: string }) {
  const blocks = useMemo(() => parseMarkdown(text), [text]);
  return (
    <div className="space-y-3">
      {blocks.map((block, i) => (
        <BlockView key={i} block={block} />
      ))}
    </div>
  );
}
