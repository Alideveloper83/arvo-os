import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  Plus, Search, MessageSquare, Pin, Trash2, Edit3, PinOff, Send, Paperclip,
  Sparkles, Copy, RefreshCw, ThumbsUp, ThumbsDown, Share2, Download, FileText, X,
  Code as CodeIcon, ListChecks, Table as TableIcon, ChevronRight, Maximize2, Minimize2,
  Wand2, Database, Compass, Layout, Folder, Target, BookOpen,
  PanelLeft, PanelRight, Mic, ChevronDown, Cpu, Circle,
  Play, Archive, Link2, Files, Bot, Bug, Rocket, Palette, Search as SearchIcon,
  ClipboardList, Eye, ArrowUpRight, Activity as ActivityIcon, HeartPulse, CheckCircle2,
  Image as ImageIcon, ScrollText, Braces, Server,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Progress } from "@/components/ui/progress";
import {
  DropdownMenu, DropdownMenuTrigger, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel,
} from "@/components/ui/dropdown-menu";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import {
  ContextMenu, ContextMenuContent, ContextMenuItem, ContextMenuSeparator, ContextMenuTrigger,
} from "@/components/ui/context-menu";
import { toast } from "sonner";
import {
  initialConversations, mockAIReply,
  type Conversation, type Message, type Artifact, type ConvBucket,
} from "@/lib/mock-data";

export const Route = createFileRoute("/_app/workspace")({
  head: () => ({ meta: [{ title: "Workspace — Arvo" }] }),
  component: WorkspacePage,
});

const MODELS = ["Claude Sonnet 4", "GPT-4o", "Gemini 1.5 Pro", "Llama 3.1 405B"];

const AI_MODES = [
  { id: "build",      label: "Build",      hint: "Ship code + UI",         icon: Wand2,   tone: "bg-primary/15 text-primary border-primary/30",
    placeholder: "Describe the product you want to build…" },
  { id: "research",   label: "Research",   hint: "Web + citations",        icon: SearchIcon, tone: "bg-warning/15 text-warning border-warning/30",
    placeholder: "What should I investigate?" },
  { id: "plan",       label: "Plan",       hint: "Roadmap + tasks",        icon: ClipboardList, tone: "bg-primary/15 text-primary border-primary/30",
    placeholder: "Describe your idea…" },
  { id: "design",     label: "Design",     hint: "UI + design system",     icon: Palette, tone: "bg-primary/15 text-primary border-primary/30",
    placeholder: "Describe the interface you want…" },
  { id: "debug",      label: "Debug",      hint: "Diagnose + fix",         icon: Bug,     tone: "bg-destructive/15 text-destructive border-destructive/30",
    placeholder: "Paste the error or explain the issue…" },
  { id: "review",     label: "Review",     hint: "Critique + audit",       icon: Eye,     tone: "bg-warning/15 text-warning border-warning/30",
    placeholder: "What should I review?" },
  { id: "deploy",     label: "Deploy",     hint: "Ship to production",     icon: Rocket,  tone: "bg-success/15 text-success border-success/30",
    placeholder: "Describe your deployment target…" },
  { id: "brainstorm", label: "Brainstorm", hint: "Explore ideas",          icon: Sparkles, tone: "bg-muted text-foreground border-border",
    placeholder: "Start with a rough idea…" },
] as const;
type AiMode = typeof AI_MODES[number]["id"];

const SLASH_COMMANDS = [
  { cmd: "/prd",       label: "Generate PRD" },
  { cmd: "/research",  label: "Research a topic" },
  { cmd: "/design",    label: "Design a screen" },
  { cmd: "/schema",    label: "Draft DB schema" },
  { cmd: "/deploy",    label: "Prepare deployment" },
];

type AgentStatus = "working" | "thinking" | "queued" | "idle" | "done";
type Agent = { id: string; name: string; role: string; status: AgentStatus; task?: string };

const BASE_AGENTS: Agent[] = [
  { id: "pm",  name: "Product Manager",  role: "Requirements", status: "idle" },
  { id: "ui",  name: "UI Designer",      role: "Interface",    status: "idle" },
  { id: "fe",  name: "Frontend Engineer",role: "Components",   status: "idle" },
  { id: "be",  name: "Backend Engineer", role: "APIs & data",  status: "idle" },
  { id: "rs",  name: "Research Agent",   role: "Web + docs",   status: "idle" },
  { id: "qa",  name: "QA Reviewer",      role: "Audit",        status: "idle" },
];

function agentsForMode(mode: AiMode, streaming: boolean): Agent[] {
  if (!streaming) return BASE_AGENTS;
  const map: Record<AiMode, Partial<Record<string, { status: AgentStatus; task: string }>>> = {
    build:      { pm: { status: "done",    task: "Requirements captured" },
                  ui: { status: "working", task: "Generating interface…" },
                  fe: { status: "queued",  task: "Waiting on design" } },
    research:   { rs: { status: "working", task: "Searching documentation…" },
                  pm: { status: "thinking",task: "Framing questions" } },
    plan:       { pm: { status: "working", task: "Structuring roadmap…" } },
    design:     { ui: { status: "working", task: "Composing layout…" } },
    debug:      { qa: { status: "working", task: "Isolating failure…" },
                  fe: { status: "thinking",task: "Reviewing trace" } },
    review:     { qa: { status: "working", task: "Auditing output…" } },
    deploy:     { be: { status: "working", task: "Provisioning runtime…" },
                  qa: { status: "queued",  task: "Preflight checks" } },
    brainstorm: { pm: { status: "thinking",task: "Expanding ideas…" } },
  };
  const overlay = map[mode] ?? {};
  return BASE_AGENTS.map((a) => overlay[a.id] ? { ...a, ...overlay[a.id]! } : a);
}

function WorkspacePage() {
  const [conversations, setConversations] = useState<Conversation[]>(initialConversations);
  const [activeId, setActiveId] = useState<string>(initialConversations[0].id);
  const [artifact, setArtifact] = useState<Artifact | null>(null);
  const [fullscreen, setFullscreen] = useState(false);
  const [leftOpen, setLeftOpen] = useState(true);
  const [rightOpen, setRightOpen] = useState(true);
  const [model, setModel] = useState("Claude Sonnet 4");
  const [mode, setMode] = useState<AiMode>("build");
  const active = conversations.find((c) => c.id === activeId)!;

  const updateConv = (id: string, fn: (c: Conversation) => Conversation) => {
    setConversations((cs) => cs.map((c) => (c.id === id ? fn(c) : c)));
  };

  const sendMessage = (text: string, attachments?: Message["attachments"]) => {
    const userMsg: Message = {
      id: crypto.randomUUID(),
      role: "user",
      content: text,
      createdAt: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
      attachments,
    };
    updateConv(activeId, (c) => ({ ...c, messages: [...c.messages, userMsg], updatedAt: "now", preview: text }));

    const replyId = crypto.randomUUID();
    updateConv(activeId, (c) => ({
      ...c,
      messages: [...c.messages, { id: replyId, role: "assistant", content: "", createdAt: "now" }],
    }));

    const full = mockAIReply(text);
    let i = 0;
    const tick = () => {
      i = Math.min(full.length, i + Math.max(2, Math.floor(Math.random() * 6)));
      updateConv(activeId, (c) => ({
        ...c,
        messages: c.messages.map((m) => (m.id === replyId ? { ...m, content: full.slice(0, i) } : m)),
      }));
      if (i < full.length) setTimeout(tick, 30);
    };
    setTimeout(tick, 200);
  };

  const newChat = () => {
    const id = crypto.randomUUID();
    setConversations((cs) => [{ id, title: "New chat", pinned: false, updatedAt: "now", bucket: "today", model, messages: [] }, ...cs]);
    setActiveId(id);
    toast.success("New chat created");
  };

  const renameChat = (id: string) => {
    const next = prompt("Rename chat:");
    if (next?.trim()) { updateConv(id, (c) => ({ ...c, title: next.trim() })); toast("Chat renamed"); }
  };
  const deleteChat = (id: string) => {
    setConversations((cs) => cs.filter((c) => c.id !== id));
    if (id === activeId) {
      const next = conversations.find((c) => c.id !== id);
      if (next) setActiveId(next.id);
    }
    toast("Chat deleted");
  };
  const duplicateChat = (id: string) => {
    const src = conversations.find((c) => c.id === id);
    if (!src) return;
    const clone: Conversation = { ...src, id: crypto.randomUUID(), title: `${src.title} (copy)`, pinned: false, updatedAt: "now", bucket: "today" };
    setConversations((cs) => [clone, ...cs]);
    setActiveId(clone.id);
    toast.success("Chat duplicated");
  };
  const archiveChat = (id: string) => {
    setConversations((cs) => cs.filter((c) => c.id !== id));
    toast("Chat archived");
  };
  const copyChatLink = (id: string) => {
    navigator.clipboard.writeText(`${location.origin}/workspace#${id}`);
    toast.success("Link copied");
  };
  const togglePin = (id: string) => updateConv(id, (c) => ({ ...c, pinned: !c.pinned }));
  const continueChat = (id: string) => { setActiveId(id); toast(`Continuing "${conversations.find((c) => c.id === id)?.title ?? ""}"`); };

  const lastMessage = active.messages[active.messages.length - 1];
  const prevUserText = active.messages[active.messages.length - 2]?.content || "";
  const isStreaming = lastMessage?.role === "assistant" && lastMessage.content.length < mockAIReply(prevUserText).length;
  const activeAgents = useMemo(() => agentsForMode(mode, isStreaming), [mode, isStreaming]);

  const ConvListContent = (
    <ConversationExplorer
      conversations={conversations}
      activeId={activeId}
      onSelect={setActiveId}
      onNew={newChat}
      onContinue={continueChat}
      onRename={renameChat}
      onDelete={deleteChat}
      onTogglePin={togglePin}
      onDuplicate={duplicateChat}
      onArchive={archiveChat}
      onCopyLink={copyChatLink}
    />
  );

  const ContextContent = (
    <ContextPanel
      project={active.project}
      model={model}
      agents={activeAgents}
      mode={mode}
    />
  );

  return (
    <div className="flex h-[calc(100vh-3rem)] overflow-hidden bg-background">
      {leftOpen && (
        <div className="hidden md:flex w-[300px] shrink-0 border-r border-border bg-sidebar/40">
          {ConvListContent}
        </div>
      )}

      <div className="flex-1 min-w-0 flex flex-col">
        <ChatToolbar
          conversation={active}
          model={model}
          onModelChange={setModel}
          mode={mode}
          onModeChange={setMode}
          leftOpen={leftOpen}
          rightOpen={rightOpen && !artifact}
          onToggleLeft={() => setLeftOpen((v) => !v)}
          onToggleRight={() => setRightOpen((v) => !v)}
          mobileLeft={ConvListContent}
          mobileRight={ContextContent}
        />
        <ChatBody
          conversation={active}
          mode={mode}
          onSend={sendMessage}
          onOpenArtifact={setArtifact}
          activeAgents={activeAgents}
          streaming={isStreaming}
        />
      </div>

      {artifact && !fullscreen && (
        <div className="hidden lg:flex w-[440px] shrink-0 border-l border-border">
          <ArtifactPanel
            artifact={artifact}
            onClose={() => setArtifact(null)}
            fullscreen={false}
            onToggleFullscreen={() => setFullscreen(true)}
          />
        </div>
      )}

      {!artifact && rightOpen && (
        <div className="hidden lg:flex w-[340px] shrink-0 border-l border-border bg-sidebar/30">
          {ContextContent}
        </div>
      )}

      {fullscreen && artifact && (
        <div className="fixed inset-0 z-50 bg-background">
          <ArtifactPanel
            artifact={artifact}
            onClose={() => { setArtifact(null); setFullscreen(false); }}
            fullscreen
            onToggleFullscreen={() => setFullscreen(false)}
          />
        </div>
      )}
    </div>
  );
}

/* ---------- CONVERSATION EXPLORER ---------- */
const bucketLabel: Record<ConvBucket, string> = {
  today: "Today", yesterday: "Yesterday", week: "Earlier", older: "Earlier",
};

type ConvActions = {
  onSelect: (id: string) => void;
  onContinue: (id: string) => void;
  onRename: (id: string) => void;
  onDelete: (id: string) => void;
  onTogglePin: (id: string) => void;
  onDuplicate: (id: string) => void;
  onArchive: (id: string) => void;
  onCopyLink: (id: string) => void;
};

function ConversationExplorer({
  conversations, activeId, onNew, ...actions
}: {
  conversations: Conversation[]; activeId: string; onNew: () => void;
} & ConvActions) {
  const [q, setQ] = useState("");
  const filtered = conversations.filter((c) => c.title.toLowerCase().includes(q.toLowerCase()));
  const pinned = filtered.filter((c) => c.pinned);
  const rest = filtered.filter((c) => !c.pinned);

  const groups = useMemo(() => {
    const g: { today: Conversation[]; yesterday: Conversation[]; earlier: Conversation[] } = { today: [], yesterday: [], earlier: [] };
    rest.forEach((c) => {
      const b = c.bucket ?? "today";
      if (b === "today") g.today.push(c);
      else if (b === "yesterday") g.yesterday.push(c);
      else g.earlier.push(c);
    });
    return g;
  }, [rest]);

  return (
    <div className="flex h-full w-full flex-col">
      <div className="px-3 pt-3 pb-2 shrink-0">
        <div className="flex items-center justify-between mb-2.5">
          <p className="text-[10px] uppercase tracking-widest text-muted-foreground font-mono">Conversations</p>
          <button
            onClick={onNew}
            className="grid h-6 w-6 place-items-center rounded-md hover:bg-accent text-muted-foreground hover:text-foreground transition-colors"
            title="New chat (⌘N)"
          >
            <Plus className="h-3.5 w-3.5" />
          </button>
        </div>
        <div className="relative">
          <Search className="absolute left-2.5 top-1/2 h-3 w-3 -translate-y-1/2 text-muted-foreground" />
          <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search conversations" className="h-8 pl-7 text-xs bg-background/60" />
        </div>
      </div>

      <ScrollArea className="flex-1">
        <div className="px-2 pb-4 space-y-5">
          {pinned.length > 0 && (
            <ConvSection label="Pinned" pinnedLook items={pinned} activeId={activeId} {...actions} />
          )}
          {groups.today.length > 0    && <ConvSection label={bucketLabel.today}     items={groups.today}     activeId={activeId} {...actions} />}
          {groups.yesterday.length > 0 && <ConvSection label={bucketLabel.yesterday} items={groups.yesterday} activeId={activeId} {...actions} />}
          {groups.earlier.length > 0   && <ConvSection label="Earlier"                items={groups.earlier}   activeId={activeId} {...actions} />}
          {filtered.length === 0 && (
            <div className="px-2 py-10 text-center text-[11px] text-muted-foreground">No matching chats</div>
          )}
        </div>
      </ScrollArea>

      <div className="border-t border-border p-2 shrink-0">
        <Button size="sm" onClick={onNew} className="h-8 w-full gap-1.5 text-xs">
          <Plus className="h-3.5 w-3.5" /> New chat
        </Button>
      </div>
    </div>
  );
}

function ConvSection({
  label, items, activeId, pinnedLook, ...a
}: { label: string; items: Conversation[]; activeId: string; pinnedLook?: boolean } & ConvActions) {
  return (
    <div className="space-y-1.5">
      <div className="flex items-center gap-1.5 px-2.5 py-1">
        {pinnedLook && <Pin className="h-2.5 w-2.5 text-primary/70" />}
        <span className="text-[10px] uppercase tracking-[0.15em] text-muted-foreground/80 font-medium">{label}</span>
        <span className="ml-auto text-[10px] text-muted-foreground/50 font-mono tabular-nums">{items.length}</span>
      </div>
      <div className="space-y-px">
        {items.map((c) => {
          const isActive = c.id === activeId;
          return (
            <ContextMenu key={c.id}>
              <ContextMenuTrigger asChild>
                <div
                  onClick={() => a.onSelect(c.id)}
                  className={`group relative rounded-lg cursor-pointer transition-all duration-150 ${
                    isActive ? "bg-primary/10 shadow-sm" : "hover:bg-accent/60"
                  }`}
                >
                  {isActive && <span className="absolute left-0 top-2.5 bottom-2.5 w-0.5 rounded-r bg-primary" aria-hidden />}
                  <div className="flex items-start gap-2 px-2.5 py-2">
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5">
                        <p className={`truncate text-[12.5px] leading-tight ${isActive ? "font-medium text-foreground" : "text-foreground/85"}`}>
                          {c.title}
                        </p>
                        {c.pinned && !pinnedLook && <Pin className="h-2.5 w-2.5 shrink-0 text-muted-foreground/60" />}
                      </div>
                      {c.preview && (
                        <p className="mt-1 truncate text-[10.5px] text-muted-foreground/90 leading-tight">{c.preview}</p>
                      )}
                      <div className="mt-1.5 flex items-center gap-1.5 text-[9.5px] text-muted-foreground/70 font-mono">
                        {c.model && (
                          <>
                            <span className="inline-flex items-center gap-1">
                              <span className="h-1 w-1 rounded-full bg-primary/60" />
                              <span className="truncate max-w-[110px]">{c.model}</span>
                            </span>
                            <span className="opacity-40">·</span>
                          </>
                        )}
                        <span className="tabular-nums whitespace-nowrap">{c.updatedAt}</span>
                      </div>
                    </div>
                  </div>
                </div>
              </ContextMenuTrigger>
              <ContextMenuContent className="w-52">
                <ContextMenuItem onClick={() => a.onContinue(c.id)}><Play className="mr-2 h-3.5 w-3.5" /> Continue</ContextMenuItem>
                <ContextMenuItem onClick={() => a.onRename(c.id)}><Edit3 className="mr-2 h-3.5 w-3.5" /> Rename</ContextMenuItem>
                <ContextMenuItem onClick={() => a.onDuplicate(c.id)}><Files className="mr-2 h-3.5 w-3.5" /> Duplicate</ContextMenuItem>
                <ContextMenuItem onClick={() => a.onTogglePin(c.id)}>
                  {c.pinned ? <><PinOff className="mr-2 h-3.5 w-3.5" /> Unpin</> : <><Pin className="mr-2 h-3.5 w-3.5" /> Pin</>}
                </ContextMenuItem>
                <ContextMenuSeparator />
                <ContextMenuItem onClick={() => a.onCopyLink(c.id)}><Link2 className="mr-2 h-3.5 w-3.5" /> Copy link</ContextMenuItem>
                <ContextMenuItem onClick={() => a.onArchive(c.id)}><Archive className="mr-2 h-3.5 w-3.5" /> Archive</ContextMenuItem>
                <ContextMenuSeparator />
                <ContextMenuItem onClick={() => a.onDelete(c.id)} className="text-destructive focus:text-destructive">
                  <Trash2 className="mr-2 h-3.5 w-3.5" /> Delete
                </ContextMenuItem>
              </ContextMenuContent>
            </ContextMenu>
          );
        })}
      </div>
    </div>
  );
}

/* ---------- CHAT TOOLBAR ---------- */
function ChatToolbar({
  conversation, model, onModelChange, mode, onModeChange, leftOpen, rightOpen, onToggleLeft, onToggleRight, mobileLeft, mobileRight,
}: {
  conversation: Conversation; model: string; onModelChange: (m: string) => void;
  mode: AiMode; onModeChange: (m: AiMode) => void;
  leftOpen: boolean; rightOpen: boolean;
  onToggleLeft: () => void; onToggleRight: () => void;
  mobileLeft: React.ReactNode; mobileRight: React.ReactNode;
}) {
  const currentMode = AI_MODES.find((m) => m.id === mode)!;
  const ModeIcon = currentMode.icon;
  return (
    <div className="flex items-center gap-1 border-b border-border px-2 sm:px-3 h-12 shrink-0 bg-background/70 backdrop-blur-sm">
      <Sheet>
        <SheetTrigger asChild>
          <Button variant="ghost" size="icon" className="h-7 w-7 md:hidden"><MessageSquare className="h-3.5 w-3.5" /></Button>
        </SheetTrigger>
        <SheetContent side="left" className="p-0 w-[300px]">{mobileLeft}</SheetContent>
      </Sheet>
      <Button variant="ghost" size="icon" className="h-7 w-7 hidden md:inline-flex" onClick={onToggleLeft} title={leftOpen ? "Hide chats" : "Show chats"}>
        <PanelLeft className="h-3.5 w-3.5" />
      </Button>

      <div className="mx-1 h-4 w-px bg-border" />

      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <button className={`inline-flex items-center gap-1.5 rounded-md border px-2 py-1 text-[11px] font-medium transition-all hover:brightness-110 ${currentMode.tone}`}>
            <ModeIcon className="h-3 w-3" />
            <span>{currentMode.label}</span>
            <ChevronDown className="h-2.5 w-2.5 opacity-60" />
          </button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="start" className="w-60">
          <DropdownMenuLabel className="text-[10px] uppercase tracking-wider text-muted-foreground">AI mode</DropdownMenuLabel>
          {AI_MODES.map((m) => {
            const Icon = m.icon;
            return (
              <DropdownMenuItem key={m.id} onClick={() => { onModeChange(m.id); toast(`Mode: ${m.label}`); }}>
                <Icon className="mr-2 h-3.5 w-3.5" />
                <span className="text-xs flex-1">{m.label}</span>
                <span className="text-[10px] text-muted-foreground">{m.hint}</span>
                {m.id === mode && <span className="ml-2 h-1.5 w-1.5 rounded-full bg-primary" />}
              </DropdownMenuItem>
            );
          })}
        </DropdownMenuContent>
      </DropdownMenu>

      <span className="hidden sm:inline text-muted-foreground/40 text-[10px] mx-0.5">/</span>

      <div className="min-w-0 flex items-center gap-1.5 flex-1">
        <h2 className="truncate text-[13px] font-medium">{conversation.title}</h2>
        {conversation.pinned && <Pin className="h-3 w-3 text-muted-foreground shrink-0" />}
      </div>

      <div className="flex items-center gap-0.5 shrink-0">
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button className="inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-[11px] text-muted-foreground hover:text-foreground hover:bg-accent/60 transition-colors">
              <Cpu className="h-3 w-3 text-primary" />
              <span className="hidden sm:inline">{model}</span>
              <ChevronDown className="h-2.5 w-2.5 opacity-50" />
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-48">
            <DropdownMenuLabel className="text-[10px] uppercase tracking-wider text-muted-foreground">Model</DropdownMenuLabel>
            {MODELS.map((m) => (
              <DropdownMenuItem key={m} onClick={() => onModelChange(m)}>
                <Cpu className="mr-2 h-3.5 w-3.5" /> <span className="text-xs">{m}</span>
                {m === model && <span className="ml-auto h-1.5 w-1.5 rounded-full bg-primary" />}
              </DropdownMenuItem>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>

        <div className="mx-1 h-4 w-px bg-border" />
        <Sheet>
          <SheetTrigger asChild>
            <Button variant="ghost" size="icon" className="h-7 w-7 lg:hidden"><PanelRight className="h-3.5 w-3.5" /></Button>
          </SheetTrigger>
          <SheetContent side="right" className="p-0 w-[340px]">{mobileRight}</SheetContent>
        </Sheet>
        <Button variant="ghost" size="icon" className="h-7 w-7 hidden lg:inline-flex" onClick={onToggleRight} title={rightOpen ? "Hide context" : "Show context"}>
          <PanelRight className="h-3.5 w-3.5" />
        </Button>
      </div>
    </div>
  );
}

/* ---------- CHAT BODY ---------- */
function ChatBody({
  conversation, mode, onSend, onOpenArtifact, activeAgents, streaming,
}: {
  conversation: Conversation;
  mode: AiMode;
  onSend: (text: string, attachments?: Message["attachments"]) => void;
  onOpenArtifact: (a: Artifact) => void;
  activeAgents: Agent[];
  streaming: boolean;
}) {
  const [input, setInput] = useState("");
  const [attachments, setAttachments] = useState<Message["attachments"]>([]);
  const [showSlash, setShowSlash] = useState(false);
  const [dragOver, setDragOver] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const endRef = useRef<HTMLDivElement>(null);
  const currentMode = AI_MODES.find((m) => m.id === mode)!;

  useEffect(() => { endRef.current?.scrollIntoView({ behavior: "smooth" }); }, [conversation.messages]);

  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = Math.min(el.scrollHeight, 220) + "px";
  }, [input]);

  const submit = () => {
    if (!input.trim() && (!attachments || attachments.length === 0)) return;
    onSend(input.trim() || "Uploaded file", attachments);
    setInput("");
    setAttachments([]);
    setShowSlash(false);
  };

  const onFiles = (files: FileList | null) => {
    if (!files || files.length === 0) return;
    const next = Array.from(files).map((f) => ({ name: f.name, size: `${(f.size / 1024).toFixed(1)} KB`, type: f.type || "file" }));
    setAttachments((a) => [...(a || []), ...next]);
    toast.success(`${next.length} file${next.length > 1 ? "s" : ""} attached`);
  };

  const lastMessage = conversation.messages[conversation.messages.length - 1];
  const prevUserText = conversation.messages[conversation.messages.length - 2]?.content || "";
  const isLastStreaming = lastMessage?.role === "assistant" && lastMessage.content.length < mockAIReply(prevUserText).length;

  const workingAgents = activeAgents.filter((a) => a.status === "working" || a.status === "thinking");

  return (
    <>
      <ScrollArea className="flex-1">
        <div className="mx-auto max-w-[820px] px-4 sm:px-8 py-10 space-y-10">
          {conversation.messages.length === 0 && <EmptyChat mode={mode} onPick={(p) => setInput(p)} />}
          {conversation.messages.map((m, idx) => (
            <MessageBubble
              key={m.id}
              message={m}
              onOpenArtifact={onOpenArtifact}
              streaming={m.id === lastMessage?.id && isLastStreaming}
              onRegenerate={() => onSend(conversation.messages[idx - 1]?.content || "")}
            />
          ))}
          {streaming && workingAgents.length > 0 && (
            <LiveAgentStrip agents={workingAgents} />
          )}
          <div ref={endRef} />
        </div>
      </ScrollArea>

      <div
        className={`border-t border-border bg-background/80 backdrop-blur-sm p-3 sm:p-5 shrink-0 transition-colors ${dragOver ? "bg-primary/5" : ""}`}
        onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
        onDragLeave={() => setDragOver(false)}
        onDrop={(e) => { e.preventDefault(); setDragOver(false); onFiles(e.dataTransfer.files); }}
      >
        <div className="mx-auto max-w-[820px]">
          {attachments && attachments.length > 0 && (
            <div className="mb-2 flex flex-wrap gap-1.5">
              {attachments.map((a, i) => (
                <div key={i} className="flex items-center gap-1.5 rounded-md border border-border bg-card px-2 py-1 text-[11px]">
                  <FileText className="h-3 w-3 text-muted-foreground" />
                  <span className="truncate max-w-[180px]">{a.name}</span>
                  <span className="text-muted-foreground font-mono">{a.size}</span>
                  <button onClick={() => setAttachments(attachments.filter((_, j) => j !== i))} className="text-muted-foreground hover:text-destructive">
                    <X className="h-3 w-3" />
                  </button>
                </div>
              ))}
            </div>
          )}
          {showSlash && (
            <div className="mb-2 rounded-xl border border-border bg-popover shadow-lg overflow-hidden">
              <p className="px-3 py-1.5 text-[10px] uppercase tracking-wider text-muted-foreground border-b border-border">Slash commands</p>
              <div className="py-1">
                {SLASH_COMMANDS.map((s) => (
                  <button
                    key={s.cmd}
                    onClick={() => { setInput(s.cmd + " "); setShowSlash(false); textareaRef.current?.focus(); }}
                    className="flex w-full items-center gap-3 px-3 py-1.5 text-left text-xs hover:bg-accent transition-colors"
                  >
                    <span className="font-mono text-primary">{s.cmd}</span>
                    <span className="text-muted-foreground">{s.label}</span>
                  </button>
                ))}
              </div>
            </div>
          )}
          <div className={`relative rounded-2xl border bg-card transition-all ${dragOver ? "border-primary/60" : "border-border focus-within:border-primary/50 focus-within:shadow-glow"}`}>
            <Textarea
              ref={textareaRef}
              value={input}
              onChange={(e) => { setInput(e.target.value); setShowSlash(e.target.value.startsWith("/") && e.target.value.length <= 6); }}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); submit(); }
                if (e.key === "Escape") setShowSlash(false);
              }}
              placeholder={currentMode.placeholder}
              className="min-h-[76px] max-h-[220px] resize-none border-0 bg-transparent px-4 pt-3.5 pb-10 text-sm focus-visible:ring-0"
            />
            <div className="absolute inset-x-2 bottom-2 flex items-center justify-between">
              <div className="flex items-center gap-0.5">
                <input ref={fileRef} type="file" multiple className="hidden" onChange={(e) => onFiles(e.target.files)} />
                <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => fileRef.current?.click()} title="Attach file"><Paperclip className="h-3.5 w-3.5" /></Button>
                <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => setShowSlash((v) => !v)} title="Slash commands">
                  <span className="text-[11px] font-mono text-muted-foreground">/</span>
                </Button>
                <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => toast("Voice input coming soon")} title="Voice"><Mic className="h-3.5 w-3.5" /></Button>
              </div>
              <div className="flex items-center gap-2">
                <kbd className="hidden sm:inline-flex h-5 items-center rounded border border-border bg-background/60 px-1.5 text-[9px] font-mono text-muted-foreground">↵ Send</kbd>
                <Button size="icon" className="h-7 w-7" onClick={submit} disabled={!input.trim() && (!attachments || attachments.length === 0)}>
                  <Send className="h-3.5 w-3.5" />
                </Button>
              </div>
            </div>
          </div>
          <p className="mt-2 text-center text-[10px] text-muted-foreground">
            {currentMode.label} mode · drag files, type <span className="font-mono text-foreground/70">/</span> for commands
          </p>
        </div>
      </div>
    </>
  );
}

function LiveAgentStrip({ agents }: { agents: Agent[] }) {
  return (
    <div className="rounded-xl border border-border bg-card/60 p-3 space-y-2 animate-in fade-in slide-in-from-bottom-2 duration-300">
      <div className="flex items-center gap-2 text-[10px] uppercase tracking-widest text-muted-foreground font-mono">
        <span className="relative flex h-1.5 w-1.5">
          <span className="absolute inline-flex h-full w-full rounded-full bg-primary/50 animate-ping" />
          <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-primary" />
        </span>
        Agents at work
      </div>
      <div className="grid gap-1.5">
        {agents.map((a) => (
          <div key={a.id} className="flex items-center gap-2.5 text-[12px]">
            <AgentStatusDot status={a.status} />
            <span className="font-medium text-foreground/90">{a.name}</span>
            <span className="text-muted-foreground">·</span>
            <span className="text-muted-foreground truncate">{a.task ?? a.role}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

function EmptyChat({ mode, onPick }: { mode: AiMode; onPick: (p: string) => void }) {
  const currentMode = AI_MODES.find((m) => m.id === mode)!;
  const promptsByMode: Record<AiMode, { icon: typeof Wand2; text: string }[]> = {
    build:      [{ icon: Wand2, text: "Build a Student Budget Tracker MVP" }, { icon: Layout, text: "Scaffold a SaaS dashboard" }, { icon: Database, text: "Wire auth and database" }, { icon: CodeIcon, text: "Generate reusable components" }],
    research:   [{ icon: SearchIcon, text: "Compare top 5 AI agent frameworks" }, { icon: Compass, text: "Analyze pricing for AI IDEs" }, { icon: BookOpen, text: "Summarize a doc I upload" }, { icon: FileText, text: "Find sources on RLS best practices" }],
    plan:       [{ icon: ClipboardList, text: "Draft a 6-week roadmap" }, { icon: Target, text: "Break MVP into milestones" }, { icon: ListChecks, text: "Turn ideas into tasks" }, { icon: Wand2, text: "Prioritize this backlog" }],
    design:     [{ icon: Palette, text: "Design a hero section" }, { icon: Layout, text: "Sketch dashboard layout" }, { icon: ImageIcon, text: "Propose a design system" }, { icon: Sparkles, text: "Refine visual hierarchy" }],
    debug:      [{ icon: Bug, text: "Diagnose this stack trace" }, { icon: CodeIcon, text: "Fix a hydration mismatch" }, { icon: SearchIcon, text: "Find the root cause" }, { icon: RefreshCw, text: "Suggest a repro test" }],
    review:     [{ icon: Eye, text: "Audit a PR summary" }, { icon: ListChecks, text: "Review this PRD" }, { icon: FileText, text: "Critique copy for tone" }, { icon: HeartPulse, text: "Check accessibility" }],
    deploy:     [{ icon: Rocket, text: "Prepare production checklist" }, { icon: Server, text: "Configure edge runtime" }, { icon: Braces, text: "Set env vars for staging" }, { icon: CheckCircle2, text: "Pre-flight release checks" }],
    brainstorm: [{ icon: Sparkles, text: "Product names for an AI OS" }, { icon: Wand2, text: "New feature directions" }, { icon: Compass, text: "Explore adjacent markets" }, { icon: Palette, text: "Wild UI experiments" }],
  };
  const ModeIcon = currentMode.icon;
  return (
    <div className="py-16 text-center space-y-6">
      <div className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-gradient-to-br from-primary/30 to-primary/0 ring-1 ring-inset ring-primary/20">
        <ModeIcon className="h-6 w-6 text-primary" />
      </div>
      <div>
        <h3 className="text-lg font-semibold">Direct your AI team</h3>
        <p className="text-xs text-muted-foreground mt-1">{currentMode.label} mode · {currentMode.hint}</p>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-w-xl mx-auto">
        {promptsByMode[mode].map((p, i) => {
          const Icon = p.icon;
          return (
            <button key={i} onClick={() => onPick(p.text)} className="flex items-start gap-2.5 rounded-lg border border-border bg-card p-3 text-left hover:border-primary/40 hover:-translate-y-0.5 transition-all">
              <Icon className="h-4 w-4 mt-0.5 text-primary shrink-0" />
              <span className="text-xs">{p.text}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

/* ---------- MESSAGE BUBBLE ---------- */
function MessageBubble({ message, onOpenArtifact, streaming, onRegenerate }: {
  message: Message; onOpenArtifact: (a: Artifact) => void; streaming?: boolean; onRegenerate: () => void;
}) {
  const [feedback, setFeedback] = useState<"up" | "down" | null>(null);

  if (message.role === "user") {
    return (
      <div className="flex justify-end">
        <div className="max-w-[80%] rounded-2xl bg-primary px-4 py-2.5 text-sm text-primary-foreground">
          {message.attachments && message.attachments.length > 0 && (
            <div className="mb-2 flex flex-wrap gap-1.5">
              {message.attachments.map((a, i) => (
                <div key={i} className="flex items-center gap-1.5 rounded-md bg-primary-foreground/10 px-2 py-1 text-[11px]">
                  <FileText className="h-3 w-3" />{a.name}
                </div>
              ))}
            </div>
          )}
          <p className="whitespace-pre-wrap leading-relaxed">{message.content}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex gap-3">
      <Avatar className="h-7 w-7 shrink-0 mt-0.5">
        <AvatarFallback className="bg-primary/20 text-primary text-[10px]">AI</AvatarFallback>
      </Avatar>
      <div className="flex-1 min-w-0 space-y-3">
        <div className="text-[14px] leading-[1.75] text-foreground/90">
          {message.content ? <RichResponse text={message.content} /> :
            (streaming && <span className="inline-flex gap-1"><span className="h-1.5 w-1.5 rounded-full bg-muted-foreground animate-pulse" /><span className="h-1.5 w-1.5 rounded-full bg-muted-foreground animate-pulse [animation-delay:200ms]" /><span className="h-1.5 w-1.5 rounded-full bg-muted-foreground animate-pulse [animation-delay:400ms]" /></span>)}
          {streaming && message.content && <span className="inline-block w-1.5 h-3.5 bg-foreground ml-0.5 animate-pulse align-middle" />}
        </div>
        {message.artifact && (
          <button onClick={() => onOpenArtifact(message.artifact!)} className="flex items-center gap-3 rounded-lg border border-border bg-card p-3 text-left hover:border-primary/40 hover:-translate-y-0.5 transition-all w-full max-w-md">
            <div className="grid h-9 w-9 place-items-center rounded-md bg-primary/15">
              {message.artifact.type === "document" && <FileText className="h-4 w-4 text-primary" />}
              {message.artifact.type === "code" && <CodeIcon className="h-4 w-4 text-primary" />}
              {message.artifact.type === "checklist" && <ListChecks className="h-4 w-4 text-primary" />}
              {message.artifact.type === "table" && <TableIcon className="h-4 w-4 text-primary" />}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-xs font-medium truncate">{message.artifact.title}</p>
              <p className="text-[10px] text-muted-foreground capitalize">{message.artifact.type} · Click to open</p>
            </div>
            <ChevronRight className="h-4 w-4 text-muted-foreground" />
          </button>
        )}
        {!streaming && message.content && (
          <div className="flex items-center gap-0.5 -ml-1 opacity-70 hover:opacity-100 transition-opacity">
            <MsgAction icon={Copy} label="Copy" onClick={() => { navigator.clipboard.writeText(message.content); toast("Copied to clipboard"); }} />
            <MsgAction icon={RefreshCw} label="Regenerate" onClick={onRegenerate} />
            <MsgAction icon={ThumbsUp} label="Like" active={feedback === "up"} onClick={() => { setFeedback("up"); toast("Thanks for the feedback"); }} />
            <MsgAction icon={ThumbsDown} label="Dislike" active={feedback === "down"} onClick={() => { setFeedback("down"); toast("Thanks for the feedback"); }} />
            <MsgAction icon={Share2} label="Share" onClick={() => toast("Share link copied")} />
            <MsgAction icon={Download} label="Export" onClick={() => toast("Exported as markdown")} />
          </div>
        )}
      </div>
    </div>
  );
}

/* ---------- RICH RESPONSE (parses simple headings/lists/code) ---------- */
function RichResponse({ text }: { text: string }) {
  const blocks = useMemo(() => parseBlocks(text), [text]);
  return (
    <div className="space-y-3">
      {blocks.map((b, i) => {
        if (b.type === "heading")
          return <h4 key={i} className="text-[11px] uppercase tracking-widest text-muted-foreground font-mono pt-1">{b.text}</h4>;
        if (b.type === "list")
          return (
            <ul key={i} className="space-y-1.5">
              {b.items.map((it, j) => (
                <li key={j} className="flex gap-2.5">
                  <span className="mt-1.5 h-1 w-1 rounded-full bg-primary/70 shrink-0" />
                  <span className="text-[13.5px] leading-relaxed" dangerouslySetInnerHTML={{ __html: inline(it) }} />
                </li>
              ))}
            </ul>
          );
        if (b.type === "code")
          return (
            <pre key={i} className="rounded-lg border border-border bg-muted/40 p-3 text-[12px] font-mono overflow-x-auto"><code>{b.text}</code></pre>
          );
        return <p key={i} className="text-[13.5px] leading-relaxed" dangerouslySetInnerHTML={{ __html: inline(b.text) }} />;
      })}
    </div>
  );
}

type Block = { type: "para"; text: string } | { type: "heading"; text: string } | { type: "list"; items: string[] } | { type: "code"; text: string };
function parseBlocks(text: string): Block[] {
  const lines = text.split("\n");
  const out: Block[] = [];
  let list: string[] | null = null;
  let code: string[] | null = null;
  const flush = () => {
    if (list) { out.push({ type: "list", items: list }); list = null; }
  };
  for (const raw of lines) {
    const line = raw.trimEnd();
    if (line.startsWith("```")) {
      if (code) { out.push({ type: "code", text: code.join("\n") }); code = null; }
      else { flush(); code = []; }
      continue;
    }
    if (code) { code.push(raw); continue; }
    if (!line.trim()) { flush(); continue; }
    if (/^#{1,3}\s+/.test(line)) { flush(); out.push({ type: "heading", text: line.replace(/^#+\s+/, "") }); continue; }
    if (/^[-*]\s+/.test(line)) { (list ??= []).push(line.replace(/^[-*]\s+/, "")); continue; }
    if (/^\d+\.\s+/.test(line)) { (list ??= []).push(line.replace(/^\d+\.\s+/, "")); continue; }
    flush();
    out.push({ type: "para", text: line });
  }
  flush();
  if (code) out.push({ type: "code", text: code.join("\n") });
  return out;
}
function inline(s: string) {
  return s
    .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
    .replace(/\*\*(.+?)\*\*/g, '<strong class="font-medium text-foreground">$1</strong>')
    .replace(/`([^`]+)`/g, '<code class="font-mono text-[12px] rounded bg-muted/60 px-1 py-0.5">$1</code>');
}

function MsgAction({ icon: Icon, label, onClick, active }: { icon: typeof Copy; label: string; onClick: () => void; active?: boolean }) {
  return (
    <button onClick={onClick} title={label} className={`h-7 w-7 grid place-items-center rounded hover:bg-accent transition-colors ${active ? "text-primary" : "text-muted-foreground"}`}>
      <Icon className="h-3.5 w-3.5" />
    </button>
  );
}

/* ---------- ARTIFACT ---------- */
function ArtifactPanel({ artifact, onClose, fullscreen, onToggleFullscreen }: {
  artifact: Artifact; onClose: () => void; fullscreen: boolean; onToggleFullscreen: () => void;
}) {
  return (
    <div className="flex h-full w-full flex-col bg-card">
      <div className="flex items-center justify-between border-b border-border px-4 h-11 shrink-0">
        <div className="flex items-center gap-2 min-w-0">
          <div className="grid h-6 w-6 place-items-center rounded bg-primary/15">
            <FileText className="h-3.5 w-3.5 text-primary" />
          </div>
          <h3 className="truncate text-sm font-medium">{artifact.title}</h3>
        </div>
        <div className="flex items-center gap-0.5">
          <Button variant="ghost" size="icon" className="h-7 w-7" onClick={onToggleFullscreen}>
            {fullscreen ? <Minimize2 className="h-3.5 w-3.5" /> : <Maximize2 className="h-3.5 w-3.5" />}
          </Button>
          <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => { navigator.clipboard.writeText(artifact.body); toast("Copied"); }}>
            <Copy className="h-3.5 w-3.5" />
          </Button>
          <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => toast.success("Downloaded")}>
            <Download className="h-3.5 w-3.5" />
          </Button>
          <Button variant="ghost" size="icon" className="h-7 w-7" onClick={onClose}>
            <X className="h-3.5 w-3.5" />
          </Button>
        </div>
      </div>
      <ScrollArea className="flex-1">
        <div className="prose prose-sm prose-invert max-w-none p-6">
          <pre className="whitespace-pre-wrap font-sans text-sm leading-relaxed bg-transparent p-0 m-0">{artifact.body}</pre>
        </div>
      </ScrollArea>
    </div>
  );
}

/* ---------- CONTEXT PANEL ---------- */
type TimelineEvent = { time: string; agent: string; action: string; status: "done" | "working" | "queued"; bucket: "today" | "yesterday" | "earlier" };

const RESOURCES = [
  { name: "PRD — Student Budget Tracker",   type: "PRD",           icon: FileText },
  { name: "Research — AI agent frameworks", type: "Research",      icon: SearchIcon },
  { name: "Design Brief v0.2",              type: "Design Brief",  icon: Palette },
  { name: "Database Schema — budgets.sql",  type: "Schema",        icon: Database },
  { name: "API Docs — arvo-core",           type: "API Docs",      icon: Braces },
  { name: "Wireframes — dashboard.fig",     type: "Wireframes",    icon: Layout },
  { name: "Brand Assets — logos.zip",       type: "Brand Assets",  icon: ImageIcon },
];

const TIMELINE: TimelineEvent[] = [
  { time: "10:24", agent: "Product Manager",   action: "Generated PRD",           status: "done",    bucket: "today" },
  { time: "10:37", agent: "UI Designer",       action: "Completed Design Brief",  status: "done",    bucket: "today" },
  { time: "10:45", agent: "Frontend Engineer", action: "Generating Components…",  status: "working", bucket: "today" },
  { time: "11:02", agent: "QA Reviewer",       action: "Queued audit pass",       status: "queued",  bucket: "today" },
  { time: "17:14", agent: "Research Agent",    action: "Compiled competitor scan",status: "done",    bucket: "yesterday" },
  { time: "09:22", agent: "Backend Engineer",  action: "Wired Plaid sandbox",     status: "done",    bucket: "earlier" },
];

const HEALTH_METRICS = [
  { label: "Build Readiness", value: 82, tone: "primary" as const },
  { label: "Project Health",  value: 91, tone: "success" as const },
  { label: "Completion",      value: 68, tone: "primary" as const },
];

const MISSING = ["Testing", "Deployment"];

function ContextPanel({ project, model, agents, mode }: {
  project?: string; model: string; agents: Agent[]; mode: AiMode;
}) {
  const currentMode = AI_MODES.find((m) => m.id === mode)!;
  const nextAction = suggestNextAction(mode);
  const workingCount = agents.filter((a) => a.status === "working" || a.status === "thinking").length;

  return (
    <div className="flex h-full w-full flex-col">
      <div className="px-4 pt-4 pb-3 border-b border-border shrink-0">
        <p className="text-[10px] uppercase tracking-widest text-muted-foreground font-mono">Project Context</p>
        <div className="mt-1 flex items-center gap-2">
          <span className="text-base">🧠</span>
          <p className="text-sm font-medium truncate">{project ?? "Arvo Platform"}</p>
        </div>
        <div className="mt-2 space-y-1">
          <div className="flex justify-between text-[10px] text-muted-foreground">
            <span>Completion</span><span className="font-mono tabular-nums">68%</span>
          </div>
          <Progress value={68} className="h-1" />
        </div>
      </div>

      <ScrollArea className="flex-1">
        <div className="py-1">
          {/* Suggested next action */}
          <div className="px-3 pt-3 pb-2">
            <button
              onClick={() => toast(nextAction.label)}
              className="group w-full rounded-xl border border-primary/30 bg-gradient-to-br from-primary/15 to-primary/5 p-3 text-left hover:from-primary/20 hover:to-primary/10 transition-all"
            >
              <div className="flex items-center gap-1.5 text-[10px] uppercase tracking-widest text-primary/90 font-mono">
                <Sparkles className="h-3 w-3" /> Suggested next
              </div>
              <p className="mt-1 text-[13px] font-medium leading-snug">{nextAction.label}</p>
              <p className="mt-0.5 text-[11px] text-muted-foreground">{nextAction.reason}</p>
              <div className="mt-2 inline-flex items-center gap-1 text-[11px] text-primary font-medium">
                Run action <ArrowUpRight className="h-3 w-3 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
              </div>
            </button>
          </div>

          <IDESection icon={Cpu} label="Runtime" defaultOpen>
            <KV k="Model" v={model} />
            <KV k="Mode" v={currentMode.label} />
            <KV k="Tokens" v="12.4k / 200k" />
            <KV k="Latency" v="1.2s" />
          </IDESection>

          <IDESection icon={HeartPulse} label="Project Health" defaultOpen>
            <div className="px-3.5 space-y-2.5 pb-1">
              {HEALTH_METRICS.map((m) => (
                <div key={m.label} className="space-y-1">
                  <div className="flex justify-between text-[10.5px]">
                    <span className="text-muted-foreground">{m.label}</span>
                    <span className={`font-mono tabular-nums ${m.tone === "success" ? "text-success" : "text-primary"}`}>{m.value}%</span>
                  </div>
                  <Progress value={m.value} className="h-1" />
                </div>
              ))}
              <div className="pt-1.5 flex items-start gap-2">
                <span className="text-[10px] uppercase tracking-widest text-muted-foreground font-mono mt-0.5">Missing</span>
                <div className="flex flex-wrap gap-1">
                  {MISSING.map((m) => (
                    <span key={m} className="rounded-full border border-warning/30 bg-warning/10 px-1.5 py-0.5 text-[10px] text-warning">{m}</span>
                  ))}
                </div>
              </div>
            </div>
          </IDESection>

          <IDESection icon={Target} label="Goals" count={3}>
            <ul className="space-y-1 text-[11.5px] text-foreground/85 px-3.5">
              <li className="flex gap-2"><Circle className="h-2 w-2 mt-1 text-primary/70 shrink-0" /> Ship Builder Workspace v1</li>
              <li className="flex gap-2"><Circle className="h-2 w-2 mt-1 text-primary/70 shrink-0" /> Reduce onboarding to &lt;2 min</li>
              <li className="flex gap-2"><Circle className="h-2 w-2 mt-1 text-primary/70 shrink-0" /> Hit 100 active builders</li>
            </ul>
          </IDESection>

          <IDESection icon={Bot} label="Active Agents" defaultOpen count={workingCount || undefined}>
            <div className="px-2 space-y-0.5">
              {agents.map((a) => {
                const emphasized = a.status === "working" || a.status === "thinking";
                return (
                  <div key={a.id} className={`flex items-center gap-2 rounded-md px-2 py-1.5 transition-colors ${emphasized ? "bg-accent/50" : "hover:bg-accent/30"}`}>
                    <AgentStatusDot status={a.status} />
                    <div className="min-w-0 flex-1">
                      <p className={`text-[11.5px] truncate leading-tight ${emphasized ? "font-medium text-foreground" : "text-foreground/80"}`}>{a.name}</p>
                      <p className="text-[10px] text-muted-foreground truncate leading-tight">{a.task ?? a.role}</p>
                    </div>
                    <span className="text-[9px] uppercase tracking-wider text-muted-foreground font-mono">{a.status}</span>
                  </div>
                );
              })}
            </div>
          </IDESection>

          <IDESection icon={Folder} label="Resources" count={RESOURCES.length}>
            <div className="space-y-px">
              {RESOURCES.map((r) => {
                const Icon = r.icon;
                return (
                  <button key={r.name} onClick={() => toast(`Opening ${r.name}`)} className="w-full flex items-center gap-2 px-3.5 py-1.5 text-left hover:bg-accent transition-colors">
                    <Icon className="h-3 w-3 text-muted-foreground shrink-0" />
                    <span className="truncate text-[11.5px]">{r.name}</span>
                    <span className="ml-auto text-[9px] uppercase tracking-wider font-mono text-muted-foreground/70 shrink-0">{r.type}</span>
                  </button>
                );
              })}
            </div>
          </IDESection>

          <IDESection icon={ActivityIcon} label="Timeline" defaultOpen count={TIMELINE.length}>
            <TimelineList />
          </IDESection>

          <IDESection icon={BookOpen} label="Memory" count={4}>
            <div className="px-3.5 space-y-1 text-[11px]">
              {[
                ["Role", "Founder & full-stack"],
                ["Stack", "TanStack, Tailwind, Supabase"],
                ["Tone", "Direct, concise"],
                ["Focus", "Shipping Arvo v1"],
              ].map(([k, v]) => (
                <div key={k} className="flex items-baseline gap-2">
                  <span className="text-muted-foreground text-[10px] uppercase tracking-wider font-mono w-14 shrink-0">{k}</span>
                  <span className="truncate text-foreground/85">{v}</span>
                </div>
              ))}
            </div>
          </IDESection>
        </div>
      </ScrollArea>
    </div>
  );
}

function suggestNextAction(mode: AiMode): { label: string; reason: string } {
  switch (mode) {
    case "build":      return { label: "Continue Dashboard Design",   reason: "Frontend engineer is generating components." };
    case "research":   return { label: "Synthesize research findings", reason: "12 sources ready for review." };
    case "plan":       return { label: "Turn milestones into tasks",   reason: "Roadmap is drafted, tasks are missing." };
    case "design":     return { label: "Review UI Components",         reason: "Design brief completed 20 min ago." };
    case "debug":      return { label: "Reproduce failing test",       reason: "QA isolated the failure path." };
    case "review":     return { label: "Approve PRD v0.1",             reason: "Reviewer completed audit pass." };
    case "deploy":     return { label: "Deploy Preview",               reason: "Preflight checks passed." };
    case "brainstorm": return { label: "Pick a direction to prototype",reason: "8 ideas generated." };
  }
}

function TimelineList() {
  const groups: Record<"today" | "yesterday" | "earlier", TimelineEvent[]> = { today: [], yesterday: [], earlier: [] };
  TIMELINE.forEach((e) => groups[e.bucket].push(e));
  return (
    <div className="px-3.5 pb-1 space-y-3">
      {(["today", "yesterday", "earlier"] as const).map((b) =>
        groups[b].length ? (
          <div key={b}>
            <p className="text-[10px] uppercase tracking-widest text-muted-foreground/80 font-mono mb-1.5">{b}</p>
            <ol className="relative space-y-2 border-l border-border pl-3">
              {groups[b].map((e, i) => (
                <li key={i} className="relative">
                  <span className={`absolute -left-[15px] top-1 grid h-3 w-3 place-items-center rounded-full border ${
                    e.status === "done" ? "border-success bg-success/20" :
                    e.status === "working" ? "border-primary bg-primary/20" :
                    "border-border bg-background"
                  }`}>
                    {e.status === "done" && <CheckCircle2 className="h-2.5 w-2.5 text-success" />}
                    {e.status === "working" && <span className="h-1 w-1 rounded-full bg-primary animate-pulse" />}
                  </span>
                  <div className="flex items-baseline gap-2">
                    <span className="font-mono text-[10px] tabular-nums text-muted-foreground shrink-0">{e.time}</span>
                    <span className="text-[11.5px] font-medium truncate">{e.agent}</span>
                  </div>
                  <p className="text-[11px] text-muted-foreground leading-snug">{e.action}</p>
                </li>
              ))}
            </ol>
          </div>
        ) : null
      )}
    </div>
  );
}

function AgentStatusDot({ status }: { status: AgentStatus }) {
  if (status === "working") return <span className="relative flex h-2 w-2 shrink-0"><span className="absolute inline-flex h-full w-full rounded-full bg-success/60 animate-ping" /><span className="relative inline-flex h-2 w-2 rounded-full bg-success" /></span>;
  if (status === "thinking") return <span className="h-2 w-2 rounded-full bg-primary animate-pulse shrink-0" />;
  if (status === "queued") return <span className="h-2 w-2 rounded-full bg-warning shrink-0" />;
  if (status === "done") return <span className="h-2 w-2 rounded-full bg-success/60 shrink-0" />;
  return <span className="h-2 w-2 rounded-full bg-muted-foreground/40 shrink-0" />;
}

function IDESection({
  icon: Icon, label, count, defaultOpen, children,
}: { icon: typeof Folder; label: string; count?: number; defaultOpen?: boolean; children: React.ReactNode }) {
  return (
    <Collapsible defaultOpen={defaultOpen} className="border-b border-border/60 last:border-b-0">
      <CollapsibleTrigger className="group flex w-full items-center gap-1.5 px-3.5 py-2 hover:bg-accent/40 transition-colors">
        <ChevronRight className="h-2.5 w-2.5 text-muted-foreground/60 transition-transform group-data-[state=open]:rotate-90" />
        <Icon className="h-3 w-3 text-muted-foreground" />
        <span className="text-[10px] uppercase tracking-widest text-muted-foreground font-medium">{label}</span>
        {count !== undefined && <span className="ml-auto text-[10px] font-mono text-muted-foreground/60 tabular-nums">{count}</span>}
      </CollapsibleTrigger>
      <CollapsibleContent className="pb-2">{children}</CollapsibleContent>
    </Collapsible>
  );
}

function KV({ k, v }: { k: string; v: string }) {
  return (
    <div className="flex items-center justify-between px-3.5 py-1 text-[11px] gap-2">
      <span className="text-muted-foreground shrink-0">{k}</span>
      <span className="font-mono text-foreground/85 tabular-nums truncate">{v}</span>
    </div>
  );
}
