import { useLayoutEffect, useMemo, useRef, useState } from "react";
import { Plus } from "lucide-react";
import { Button } from "@/shared/ui/button";
import {
  CORE_KEY,
  deriveKnowledgeGraph,
  matchingConcepts,
  type GraphEdge,
  type GraphNode,
  type KnowledgeGraph,
} from "../state/knowledge-graph";
import type { KnowledgeItem } from "../types/knowledge.types";
import { timeAgo, typeMeta } from "../utils/format";

/** Below this the network is noise, so the Core switches to a minimal reading state. */
const MIN_ITEMS_FOR_NETWORK = 3;
const PANEL_LIMIT = 5;

interface CoreProps {
  projectName: string;
  items: KnowledgeItem[];
  /** Active Knowledge Base search term — mutes concepts it does not touch. */
  query: string;
  onOpenItem: (item: KnowledgeItem) => void;
  onExplore: (node: GraphNode) => void;
  onAdd: () => void;
}

export function KnowledgeCore(props: CoreProps) {
  if (props.items.length < MIN_ITEMS_FOR_NETWORK) return <MinimalCore {...props} />;
  return <ConceptNetwork {...props} />;
}

function CoreShell({ children }: { children: React.ReactNode }) {
  return <section className="rounded-lg border border-border/60 bg-card/50 px-3 py-3.5 sm:px-4">{children}</section>;
}

function CoreHeading({ right }: { right?: React.ReactNode }) {
  return (
    <div className="flex items-baseline gap-3">
      <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">Knowledge core</p>
      <div className="h-px flex-1 bg-border/60" aria-hidden="true" />
      {right}
    </div>
  );
}

function SourceRow({ item, onOpen, meta }: {
  item: KnowledgeItem;
  onOpen: (item: KnowledgeItem) => void;
  meta?: string;
}) {
  const { Icon, accent } = typeMeta[item.type];
  return (
    <li>
      <button
        type="button"
        onClick={() => onOpen(item)}
        className="flex w-full min-w-0 items-center gap-2.5 rounded-md px-1.5 py-1.5 text-left text-[13px] transition-colors duration-150 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring/50 hover:bg-accent/50"
      >
        <Icon className={`h-3 w-3 shrink-0 ${accent}`} aria-hidden="true" />
        <span className="line-clamp-1 min-w-0 flex-1 break-words">{item.title}</span>
        <span className="shrink-0 text-[10px] uppercase tracking-[0.12em] text-muted-foreground">
          {meta ?? typeMeta[item.type].label}
        </span>
      </button>
    </li>
  );
}

/** 1–2 sources: too little for a network, so the Core reads as a compact index. */
function MinimalCore({ projectName, items, onOpenItem, onAdd }: CoreProps) {
  return (
    <CoreShell>
      <CoreHeading />
      <div className="mt-2 flex items-center gap-2 px-1.5">
        <p className="truncate text-sm font-semibold">{projectName}</p>
        <span className="shrink-0 rounded bg-accent/60 px-1.5 py-0.5 text-[10px] text-muted-foreground">
          {items.length} {items.length === 1 ? "source" : "sources"}
        </span>
      </div>
      <ul className="mt-1 space-y-0.5">
        {items.map((item) => (
          <SourceRow key={item.id} item={item} onOpen={onOpenItem} meta={timeAgo(item.updatedAt)} />
        ))}
      </ul>
      <p className="mt-2 px-1.5 text-[11px] leading-relaxed text-muted-foreground">
        The knowledge network appears once the project holds a few more sources.
      </p>
      <Button size="sm" variant="outline" className="mt-2 h-7 gap-1.5 px-1.5 text-xs" onClick={onAdd}>
        <Plus className="h-3 w-3" /> Add Knowledge
      </Button>
    </CoreShell>
  );
}

function ConceptNetwork({ projectName, items, query, onOpenItem, onExplore }: CoreProps) {
  const boxRef = useRef<HTMLDivElement>(null);
  const [box, setBox] = useState({ width: 640, height: 290 });
  const [selectedKey, setSelectedKey] = useState<string | null>(null);
  const [hoveredKey, setHoveredKey] = useState<string | null>(null);

  // 1 svg unit = 1 css pixel, so labels keep their size on every breakpoint.
  useLayoutEffect(() => {
    const el = boxRef.current;
    if (!el) return;
    const measure = () => {
      const width = Math.round(el.clientWidth);
      const height = Math.round(el.clientHeight);
      if (width < 240 || height < 160) return;
      setBox((prev) =>
        Math.abs(prev.width - width) > 6 || Math.abs(prev.height - height) > 6 ? { width, height } : prev,
      );
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    window.addEventListener('resize', measure);
    return () => {
      ro.disconnect();
      window.removeEventListener('resize', measure);
    };
  }, []);

  const graph = useMemo(() => deriveKnowledgeGraph(items, box), [items, box]);
  const byId = useMemo(() => new Map(items.map((i) => [i.id, i])), [items]);
  const matches = useMemo(() => matchingConcepts(graph.nodes, query, byId), [graph.nodes, query, byId]);
  const searching = query.trim() !== "" && matches !== null;

  const selected = selectedKey ? graph.nodes.find((n) => n.key === selectedKey) ?? null : null;
  const focusKey = hoveredKey ?? selectedKey;
  const isMuted = (key: string) => {
    if (selectedKey && key !== selectedKey && !graph.neighbors.get(selectedKey)?.has(key)) return true;
    if (matches && !matches.has(key)) return true;
    return false;
  };
  const isSelected = (key: string) => selectedKey === key;
  const isMatch = (key: string) => matches?.has(key) ?? false;

  const panelItems = selected
    ? selected.itemIds.map((id) => byId.get(id)).filter((i): i is KnowledgeItem => !!i).slice(0, PANEL_LIMIT)
    : [];

  const toggle = (node: GraphNode) => setSelectedKey((k) => (k === node.key ? null : node.key));
  const nameWidth = Math.min(148, 20 + projectName.length * 6.6);

  return (
    <CoreShell>
      <CoreHeading
        right={
          selected ? (
            <button
              type="button"
              className="shrink-0 text-[11px] text-muted-foreground transition-colors duration-150 hover:text-foreground"
              onClick={() => setSelectedKey(null)}
            >
              Clear selection
            </button>
          ) : undefined
        }
      />

      <div
        ref={boxRef}
        className="relative mx-auto mt-1 h-[230px] w-full max-w-[680px] sm:h-[260px] lg:h-[290px]"
      >
        <svg
          width="100%"
          height="100%"
          viewBox={`0 0 ${box.width} ${box.height}`}
          className="block select-none overflow-hidden"
          role="img"
          aria-label={`Knowledge network for ${projectName}: ${graph.nodes.map((n) => `${n.label} (${n.count})`).join(", ")}`}
        >
          <defs>
            <radialGradient id="coreGlow" cx="50%" cy="50%" r="50%">
              <stop offset="0%" style={{ stopColor: "var(--primary)", stopOpacity: 0.16 }} />
              <stop offset="100%" style={{ stopColor: "var(--primary)", stopOpacity: 0 }} />
            </radialGradient>
          </defs>

          <circle cx={graph.core.x} cy={graph.core.y} r={graph.core.r + 40} fill="url(#coreGlow)" aria-hidden="true" />

          {graph.edges.map((e, idx) => (
            <Edge
              key={`${e.kind}-${e.a}-${e.b}-${idx}`}
              edge={e}
              graph={graph}
              focusKey={focusKey}
              muted={isMuted(e.a) && isMuted(e.b)}
            />
          ))}

          {/* Project hub */}
          <g>
            <rect
              x={graph.core.x - nameWidth / 2}
              y={graph.core.y - 21}
              width={nameWidth}
              height={42}
              rx={10}
              className="fill-primary/15 stroke-primary/50"
              strokeWidth={1.2}
            />
            <text
              x={graph.core.x}
              y={graph.core.y - 4}
              textAnchor="middle"
              fontSize={11}
              className="fill-foreground font-semibold uppercase tracking-wide"
            >
              {projectName.length > 18 ? `${projectName.slice(0, 17)}…` : projectName}
            </text>
            <text x={graph.core.x} y={graph.core.y + 11} textAnchor="middle" fontSize={9.5} className="fill-muted-foreground">
              {graph.core.sources} {graph.core.sources === 1 ? "source" : "sources"}
            </text>
          </g>

          {graph.nodes.map((n) => {
            const active = isSelected(n.key) || hoveredKey === n.key;
            const muted = isMuted(n.key);
            const scale = isSelected(n.key) ? 1.1 : active ? 1.06 : 1;
            const lit = isSelected(n.key) || isMatch(n.key);
            const label = n.label.length > 12 ? `${n.label.slice(0, 11)}…` : n.label;
            return (
              <g
                key={n.key}
                transform={`translate(${n.x} ${n.y})`}
                className="cursor-pointer outline-none"
                role="button"
                tabIndex={0}
                aria-label={`${n.label}: ${n.count} ${n.count === 1 ? "source" : "sources"}`}
                aria-pressed={isSelected(n.key)}
                onMouseEnter={() => setHoveredKey(n.key)}
                onMouseLeave={() => setHoveredKey(null)}
                onClick={() => toggle(n)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    toggle(n);
                  }
                }}
              >
                <g
                  style={{
                    transform: `scale(${scale})`,
                    transition: "transform 150ms ease, opacity 200ms ease",
                    opacity: muted ? 0.3 : 1,
                  }}
                >
                  {isSelected(n.key) && <circle r={n.r + 8} className="fill-primary/10" aria-hidden="true" />}
                  <circle
                    r={n.r}
                    className={lit ? "fill-primary/25 stroke-primary/70" : "fill-accent/70 stroke-border"}
                    strokeWidth={active ? 1.5 : 1.1}
                  />
                  <text
                    y={n.r + 13}
                    textAnchor="middle"
                    fontSize={11}
                    className={active || lit ? "fill-foreground" : "fill-muted-foreground"}
                    style={{ transition: "fill 150ms ease" }}
                  >
                    {label}
                  </text>
                  <text y={n.r + 24} textAnchor="middle" fontSize={9} className="fill-muted-foreground/80">
                    {n.count} {n.count === 1 ? "source" : "sources"}
                  </text>
                </g>
              </g>
            );
          })}
        </svg>
      </div>

      <div className="mt-2 flex px-1.5">
        <div className="flex divide-x divide-border/60">
          <Stat value={graph.summary.sources} label="Sources" />
          <Stat value={graph.summary.concepts} label="Concepts" />
          <Stat value={graph.summary.types} label="Types" />
        </div>
      </div>

      {selected ? (
        <div className="mt-2 border-t border-border/60 pt-2.5">
          <p className="px-1.5 text-[9.5px] font-semibold uppercase tracking-[0.14em] text-primary/90">Concept</p>
          <div className="mt-0.5 flex items-baseline gap-2 px-1.5">
            <p className="text-[13.5px] font-semibold">{selected.label}</p>
            <p className="text-xs text-muted-foreground">
              {selected.count} related {selected.count === 1 ? "source" : "sources"}
            </p>
          </div>
          <ul className="mt-1.5 space-y-0.5">
            {panelItems.map((item) => (
              <SourceRow key={item.id} item={item} onOpen={onOpenItem} />
            ))}
          </ul>
          <button
            type="button"
            className="mt-1.5 px-1.5 text-xs font-medium text-primary underline-offset-2 transition-colors duration-150 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring/50 hover:text-foreground hover:underline"
            onClick={() => onExplore(selected)}
          >
            View all
          </button>
        </div>
      ) : (
        <p className="mt-2 border-t border-border/60 pt-2.5 px-1.5 text-[11px] text-muted-foreground">
          {searching
            ? `${matches?.size ?? 0} ${matches?.size === 1 ? "concept" : "concepts"} match “${query.trim()}”.`
            : "Click a concept to explore its sources."}
        </p>
      )}
    </CoreShell>
  );
}

function Stat({ value, label }: { value: number; label: string }) {
  return (
    <div className="px-4 first:pl-0">
      <p className="text-[13px] font-semibold tabular-nums leading-tight">{value}</p>
      <p className="mt-0.5 text-[9.5px] uppercase tracking-[0.14em] text-muted-foreground">{label}</p>
    </div>
  );
}

function Edge({ edge, graph, focusKey, muted }: {
  edge: GraphEdge;
  graph: KnowledgeGraph;
  focusKey: string | null;
  muted: boolean;
}) {
  const point = (key: string) => (key === CORE_KEY ? graph.core : graph.nodes.find((n) => n.key === key));
  const a = point(edge.a);
  const b = point(edge.b);
  if (!a || !b) return null;

  if (edge.kind === "hub") {
    const active = focusKey !== null && (edge.a === focusKey || edge.b === focusKey);
    return (
      <line
        x1={a.x} y1={a.y} x2={b.x} y2={b.y}
        className={active ? "stroke-primary/45" : "stroke-border/60"}
        strokeWidth={active ? 1.3 : 0.9}
        style={{ opacity: muted ? 0.35 : 1, transition: "opacity 200ms ease, stroke-width 150ms ease" }}
      />
    );
  }

  const shared = edge.kind === "shared";
  const active = focusKey !== null && (edge.a === focusKey || edge.b === focusKey);
  return (
    <line
      x1={a.x} y1={a.y} x2={b.x} y2={b.y}
      className={active ? "stroke-primary/60" : shared ? "stroke-foreground/25" : "stroke-border"}
      strokeWidth={active ? 1.6 : Math.min(2.2, 0.7 + edge.weight * 0.45)}
      strokeDasharray={shared ? undefined : "3 4"}
      style={{ opacity: muted ? 0.25 : shared ? 0.9 : 0.55, transition: "opacity 200ms ease, stroke-width 150ms ease" }}
    />
  );
}
