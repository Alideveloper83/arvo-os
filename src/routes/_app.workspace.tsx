import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  Plus, Search, MessageSquare, Pin, MoreHorizontal, Trash2, Edit3, PinOff, Send, Paperclip,
  Sparkles, Copy, RefreshCw, ThumbsUp, ThumbsDown, Share2, Download, FileText, X,
  Code as CodeIcon, ListChecks, Table as TableIcon, ChevronRight, Maximize2, Minimize2,
  Wand2, Database, Compass, Layout, Folder, Target, Activity, BookOpen,
  PanelLeft, PanelRight, Mic, ChevronDown, Cpu, Circle, FolderKanban, Zap,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Progress } from "@/components/ui/progress";
import {
  DropdownMenu, DropdownMenuTrigger, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator,
} from "@/components/ui/dropdown-menu";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { toast } from "sonner";
import {
  initialConversations, initialSkills, mockAIReply,
  type Conversation, type Message, type Artifact, type Skill, type ConvBucket,
} from "@/lib/mock-data";

export const Route = createFileRoute("/_app/workspace")({
  head: () => ({ meta: [{ title: "Workspace — Arvo" }] }),
  component: WorkspacePage,
});

const MODELS = ["Claude Sonnet 4", "GPT-4o", "Gemini 1.5 Pro", "Llama 3.1 405B"];
const AI_MODES = [
  { id: "build",      label: "Build",      hint: "Ship code + UI", tone: "bg-primary/15 text-primary border-primary/30" },
  { id: "research",   label: "Research",   hint: "Web + citations", tone: "bg-warning/15 text-warning border-warning/30" },
  { id: "plan",       label: "Plan",       hint: "Roadmap + tasks", tone: "bg-primary/15 text-primary border-primary/30" },
  { id: "design",     label: "Design",     hint: "UI + design system", tone: "bg-primary/15 text-primary border-primary/30" },
  { id: "debug",      label: "Debug",      hint: "Diagnose + fix", tone: "bg-destructive/15 text-destructive border-destructive/30" },
  { id: "review",     label: "Review",     hint: "Critique + audit", tone: "bg-warning/15 text-warning border-warning/30" },
  { id: "deploy",     label: "Deploy",     hint: "Ship to production", tone: "bg-success/15 text-success border-success/30" },
  { id: "brainstorm", label: "Brainstorm", hint: "Explore ideas", tone: "bg-muted text-foreground border-border" },
] as const;
type AiMode = typeof AI_MODES[number]["id"];

function WorkspacePage() {
  const [conversations, setConversations] = useState<Conversation[]>(initialConversations);
  const [activeId, setActiveId] = useState<string>(initialConversations[0].id);
  const [skills, setSkills] = useState<Skill[]>(initialSkills);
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
  const togglePin = (id: string) => updateConv(id, (c) => ({ ...c, pinned: !c.pinned }));

  const ConvListContent = (
    <ConversationExplorer
      conversations={conversations}
      activeId={activeId}
      onSelect={setActiveId}
      onNew={newChat}
      onRename={renameChat}
      onDelete={deleteChat}
      onTogglePin={togglePin}
    />
  );

  const ContextContent = <ContextPanel skills={skills} setSkills={setSkills} project={active.project} model={model} />;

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
          onSend={sendMessage}
          onOpenArtifact={setArtifact}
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

/* ---------- CONVERSATION EXPLORER (300px) ---------- */
const bucketLabel: Record<ConvBucket, string> = {
  today: "Today", yesterday: "Yesterday", week: "This week", older: "Older",
};

function ConversationExplorer({
  conversations, activeId, onSelect, onNew, onRename, onDelete, onTogglePin,
}: {
  conversations: Conversation[]; activeId: string;
  onSelect: (id: string) => void; onNew: () => void;
  onRename: (id: string) => void; onDelete: (id: string) => void; onTogglePin: (id: string) => void;
}) {
  const [q, setQ] = useState("");
  const filtered = conversations.filter((c) => c.title.toLowerCase().includes(q.toLowerCase()));
  const pinned = filtered.filter((c) => c.pinned);
  const rest = filtered.filter((c) => !c.pinned);

  const groups = useMemo(() => {
    const g: Record<ConvBucket, Conversation[]> = { today: [], yesterday: [], week: [], older: [] };
    rest.forEach((c) => g[(c.bucket ?? "today")].push(c));
    return g;
  }, [rest]);

  return (
    <div className="flex h-full w-full flex-col">
      {/* Header */}
      <div className="px-3 pt-3 pb-2 shrink-0">
        <div className="flex items-center justify-between mb-2">
          <p className="text-[10px] uppercase tracking-widest text-muted-foreground font-mono">Chats</p>
          <button
            onClick={onNew}
            className="grid h-6 w-6 place-items-center rounded-md hover:bg-accent text-muted-foreground hover:text-foreground transition-colors"
            title="New chat"
          >
            <Plus className="h-3.5 w-3.5" />
          </button>
        </div>
        <div className="relative">
          <Search className="absolute left-2.5 top-1/2 h-3 w-3 -translate-y-1/2 text-muted-foreground" />
          <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search chats" className="h-8 pl-7 text-xs bg-background/60" />
        </div>
      </div>

      <ScrollArea className="flex-1">
        <div className="px-2 pb-4 space-y-4">
          {pinned.length > 0 && (
            <ConvSection label="Pinned" pinnedLook items={pinned} activeId={activeId}
              onSelect={onSelect} onRename={onRename} onDelete={onDelete} onTogglePin={onTogglePin} />
          )}
          {(["today", "yesterday", "week", "older"] as ConvBucket[]).map((b) =>
            groups[b].length > 0 ? (
              <ConvSection key={b} label={bucketLabel[b]} items={groups[b]} activeId={activeId}
                onSelect={onSelect} onRename={onRename} onDelete={onDelete} onTogglePin={onTogglePin} />
            ) : null
          )}
          {filtered.length === 0 && (
            <div className="px-2 py-8 text-center text-[11px] text-muted-foreground">No matching chats</div>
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
  label, items, activeId, pinnedLook, onSelect, onRename, onDelete, onTogglePin,
}: {
  label: string; items: Conversation[]; activeId: string; pinnedLook?: boolean;
  onSelect: (id: string) => void; onRename: (id: string) => void;
  onDelete: (id: string) => void; onTogglePin: (id: string) => void;
}) {
  return (
    <div className="space-y-1">
      <div className="flex items-center gap-1.5 px-2 py-1">
        {pinnedLook && <Pin className="h-2.5 w-2.5 text-primary/70" />}
        <span className="text-[10px] uppercase tracking-widest text-muted-foreground/80 font-medium">{label}</span>
        <span className="ml-auto text-[10px] text-muted-foreground/50 font-mono tabular-nums">{items.length}</span>
      </div>
      <div className="space-y-0.5">
        {items.map((c) => {
          const active = c.id === activeId;
          return (
            <div
              key={c.id}
              onClick={() => onSelect(c.id)}
              className={`group relative rounded-lg cursor-pointer transition-colors ${
                active ? "bg-primary/10" : "hover:bg-accent/50"
              }`}
            >
              {active && <span className="absolute left-0 top-2.5 bottom-2.5 w-0.5 rounded-r bg-primary" aria-hidden />}
              <div className="flex items-start gap-2 px-2.5 py-2 pr-8">
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5">
                    <p className={`truncate text-[12.5px] leading-tight ${active ? "font-medium text-foreground" : "text-foreground/85"}`}>
                      {c.title}
                    </p>
                    {c.pinned && !pinnedLook && <Pin className="h-2.5 w-2.5 shrink-0 text-muted-foreground/60" />}
                  </div>
                  {c.preview && (
                    <p className="mt-1 truncate text-[10.5px] text-muted-foreground leading-tight">{c.preview}</p>
                  )}
                  <div className="mt-1.5 flex items-center gap-1.5 text-[9.5px] text-muted-foreground/70 font-mono">
                    {c.model && (
                      <>
                        <span className="inline-flex items-center gap-1">
                          <span className="h-1 w-1 rounded-full bg-primary/60" />
                          {c.model}
                        </span>
                        <span className="opacity-50">·</span>
                      </>
                    )}
                    <span className="tabular-nums">{c.updatedAt}</span>
                  </div>
                </div>
              </div>
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <button
                    onClick={(e) => e.stopPropagation()}
                    className="absolute right-1.5 top-1.5 grid h-6 w-6 place-items-center rounded opacity-0 group-hover:opacity-100 hover:bg-background/60 transition-opacity"
                    aria-label={`${c.title} actions`}
                  >
                    <MoreHorizontal className="h-3 w-3" />
                  </button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-40" onClick={(e) => e.stopPropagation()}>
                  <DropdownMenuItem onClick={() => onTogglePin(c.id)}>
                    {c.pinned ? <><PinOff className="mr-2 h-3.5 w-3.5" /> Unpin</> : <><Pin className="mr-2 h-3.5 w-3.5" /> Pin</>}
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => onRename(c.id)}><Edit3 className="mr-2 h-3.5 w-3.5" /> Rename</DropdownMenuItem>
                  <DropdownMenuItem onClick={() => onDelete(c.id)} className="text-destructive focus:text-destructive">
                    <Trash2 className="mr-2 h-3.5 w-3.5" /> Delete
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          );
        })}
      </div>
    </div>
  );
}

/* ---------- CHAT TOOLBAR — IDE-style ---------- */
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
  return (
    <div className="flex items-center gap-1 border-b border-border px-2 sm:px-3 h-12 shrink-0 bg-background/70 backdrop-blur-sm">
      {/* Mobile chats */}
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

      {/* AI Mode selector */}
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <button className={`inline-flex items-center gap-1.5 rounded-md border px-2 py-1 text-[11px] font-medium transition-colors ${currentMode.tone}`}>
            <Sparkles className="h-3 w-3" />
            <span>{currentMode.label}</span>
            <ChevronDown className="h-2.5 w-2.5 opacity-60" />
          </button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="start" className="w-56">
          <DropdownMenuLabel className="text-[10px] uppercase tracking-wider text-muted-foreground">AI mode</DropdownMenuLabel>
          {AI_MODES.map((m) => (
            <DropdownMenuItem key={m.id} onClick={() => { onModeChange(m.id); toast(`Mode: ${m.label}`); }}>
              <Sparkles className="mr-2 h-3.5 w-3.5" />
              <span className="text-xs flex-1">{m.label}</span>
              <span className="text-[10px] text-muted-foreground">{m.hint}</span>
              {m.id === mode && <span className="ml-2 h-1.5 w-1.5 rounded-full bg-primary" />}
            </DropdownMenuItem>
          ))}
        </DropdownMenuContent>
      </DropdownMenu>

      <span className="hidden sm:inline text-muted-foreground/40 text-[10px] mx-0.5">/</span>


      {/* Title */}
      <div className="min-w-0 flex items-center gap-1.5 flex-1">
        <h2 className="truncate text-[13px] font-medium">{conversation.title}</h2>
        {conversation.pinned && <Pin className="h-3 w-3 text-muted-foreground shrink-0" />}
      </div>

      {/* Right rail — model, memory, agents */}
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

        <button
          onClick={() => toast("4 memories active")}
          className="hidden sm:inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-[11px] text-muted-foreground hover:text-foreground hover:bg-accent/60 transition-colors"
        >
          <Database className="h-3 w-3" />
          <span>Memory · 4</span>
        </button>

        <button
          onClick={() => toast("3 agents idle")}
          className="hidden md:inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-[11px] text-muted-foreground hover:text-foreground hover:bg-accent/60 transition-colors"
        >
          <span className="h-1.5 w-1.5 rounded-full bg-success animate-pulse" />
          <span>Agents ready</span>
        </button>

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

function ChatBody({
  conversation, onSend, onOpenArtifact,
}: {
  conversation: Conversation;
  onSend: (text: string, attachments?: Message["attachments"]) => void;
  onOpenArtifact: (a: Artifact) => void;
}) {
  const [input, setInput] = useState("");
  const [attachments, setAttachments] = useState<Message["attachments"]>([]);
  const fileRef = useRef<HTMLInputElement>(null);
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => { endRef.current?.scrollIntoView({ behavior: "smooth" }); }, [conversation.messages]);

  const submit = () => {
    if (!input.trim() && (!attachments || attachments.length === 0)) return;
    onSend(input.trim() || "Uploaded file", attachments);
    setInput("");
    setAttachments([]);
  };

  const onFiles = (files: FileList | null) => {
    if (!files) return;
    const next = Array.from(files).map((f) => ({ name: f.name, size: `${(f.size / 1024).toFixed(1)} KB`, type: f.type || "file" }));
    setAttachments((a) => [...(a || []), ...next]);
    toast.success(`${next.length} file${next.length > 1 ? "s" : ""} attached`);
  };

  const lastMessage = conversation.messages[conversation.messages.length - 1];
  const prevUserText = conversation.messages[conversation.messages.length - 2]?.content || "";
  const isStreaming = lastMessage?.role === "assistant" && lastMessage.content.length < mockAIReply(prevUserText).length;

  return (
    <>
      <ScrollArea className="flex-1">
        <div className="mx-auto max-w-[820px] px-4 sm:px-8 py-10 space-y-8">
          {conversation.messages.length === 0 && <EmptyChat onPick={(p) => setInput(p)} />}
          {conversation.messages.map((m, idx) => (
            <MessageBubble
              key={m.id}
              message={m}
              onOpenArtifact={onOpenArtifact}
              streaming={m.id === lastMessage?.id && isStreaming}
              onRegenerate={() => onSend(conversation.messages[idx - 1]?.content || "")}
            />
          ))}
          <div ref={endRef} />
        </div>
      </ScrollArea>

      <div className="border-t border-border bg-background/80 backdrop-blur-sm p-3 sm:p-5 shrink-0">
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
          <div className="relative rounded-2xl border border-border bg-card focus-within:border-primary/50 focus-within:shadow-glow transition-all">
            <Textarea
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); submit(); } }}
              placeholder="Message Arvo…"
              className="min-h-[76px] resize-none border-0 bg-transparent px-4 pt-3.5 pb-10 text-sm focus-visible:ring-0"
            />
            <div className="absolute inset-x-2 bottom-2 flex items-center justify-between">
              <div className="flex items-center gap-0.5">
                <input ref={fileRef} type="file" multiple className="hidden" onChange={(e) => onFiles(e.target.files)} />
                <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => fileRef.current?.click()}><Paperclip className="h-3.5 w-3.5" /></Button>
                <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => toast("Voice input coming soon")}><Mic className="h-3.5 w-3.5" /></Button>
              </div>
              <Button size="icon" className="h-7 w-7" onClick={submit} disabled={!input.trim() && (!attachments || attachments.length === 0)}>
                <Send className="h-3.5 w-3.5" />
              </Button>
            </div>
          </div>
          <p className="mt-2 text-center text-[10px] text-muted-foreground">Arvo can make mistakes. Verify important info.</p>
        </div>
      </div>
    </>
  );
}

function EmptyChat({ onPick }: { onPick: (p: string) => void }) {
  const prompts = [
    { icon: Wand2, text: "Generate a PRD for a SaaS idea" },
    { icon: Compass, text: "Research the top 3 AI agent frameworks" },
    { icon: Layout, text: "Design a landing page hero section" },
    { icon: Database, text: "Sketch a Postgres schema for a budget app" },
  ];
  return (
    <div className="py-16 text-center space-y-6">
      <div className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-gradient-to-br from-primary/30 to-primary/0 ring-1 ring-inset ring-primary/20">
        <Sparkles className="h-6 w-6 text-primary" />
      </div>
      <div>
        <h3 className="text-lg font-semibold">How can I help?</h3>
        <p className="text-xs text-muted-foreground">Start a conversation or pick a prompt below.</p>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-w-xl mx-auto">
        {prompts.map((p, i) => (
          <button key={i} onClick={() => onPick(p.text)} className="flex items-start gap-2.5 rounded-lg border border-border bg-card p-3 text-left hover:border-primary/40 transition-colors">
            <p.icon className="h-4 w-4 mt-0.5 text-primary shrink-0" />
            <span className="text-xs">{p.text}</span>
          </button>
        ))}
      </div>
    </div>
  );
}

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
      <div className="flex-1 min-w-0 space-y-2">
        <div className="text-[14px] whitespace-pre-wrap leading-[1.7] text-foreground/90">
          {message.content || (streaming && <span className="inline-flex gap-1"><span className="h-1.5 w-1.5 rounded-full bg-muted-foreground animate-pulse" /><span className="h-1.5 w-1.5 rounded-full bg-muted-foreground animate-pulse [animation-delay:200ms]" /><span className="h-1.5 w-1.5 rounded-full bg-muted-foreground animate-pulse [animation-delay:400ms]" /></span>)}
          {streaming && message.content && <span className="inline-block w-1.5 h-3.5 bg-foreground ml-0.5 animate-pulse" />}
        </div>
        {message.artifact && (
          <button onClick={() => onOpenArtifact(message.artifact!)} className="flex items-center gap-3 rounded-lg border border-border bg-card p-3 text-left hover:border-primary/40 transition-colors w-full max-w-md">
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
        {!streaming && (
          <div className="flex items-center gap-0.5 -ml-1">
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

/* ---------- CONTEXT PANEL (IDE-style, collapsible sections) ---------- */
function ContextPanel({ skills, setSkills, project, model }: {
  skills: Skill[]; setSkills: (s: Skill[]) => void; project?: string; model: string;
}) {
  return (
    <div className="flex h-full w-full flex-col">
      <div className="px-4 pt-4 pb-3 border-b border-border shrink-0">
        <p className="text-[10px] uppercase tracking-widest text-muted-foreground font-mono">Context</p>
        <div className="mt-1 flex items-center gap-2">
          <span className="text-base">🧠</span>
          <p className="text-sm font-medium truncate">{project ?? "Arvo Platform"}</p>
        </div>
        <div className="mt-2 space-y-1">
          <div className="flex justify-between text-[10px] text-muted-foreground">
            <span>Progress</span><span className="font-mono tabular-nums">68%</span>
          </div>
          <Progress value={68} className="h-1" />
        </div>
      </div>
      <ScrollArea className="flex-1">
        <div className="py-1">
          <IDESection icon={Cpu} label="Runtime" defaultOpen>
            <KV k="Model" v={model} />
            <KV k="Tokens" v="12.4k / 200k" />
            <KV k="Cost" v="$0.18" />
            <KV k="Latency" v="1.2s" />
          </IDESection>

          <IDESection icon={Target} label="Goals" defaultOpen count={3}>
            <ul className="space-y-1 text-[11.5px] text-foreground/85 px-3.5">
              <li className="flex gap-2"><Circle className="h-2 w-2 mt-1 text-primary/70 shrink-0" /> Ship Builder Workspace v1</li>
              <li className="flex gap-2"><Circle className="h-2 w-2 mt-1 text-primary/70 shrink-0" /> Reduce onboarding to &lt;2 min</li>
              <li className="flex gap-2"><Circle className="h-2 w-2 mt-1 text-primary/70 shrink-0" /> Hit 100 active builders</li>
            </ul>
          </IDESection>

          <IDESection icon={Folder} label="Documents" count={3}>
            {["arvo-prd.md", "research-notes.pdf", "brand-guidelines.docx"].map((d) => (
              <button key={d} className="w-full flex items-center gap-2 px-3.5 py-1.5 text-left text-[11.5px] hover:bg-accent transition-colors">
                <FileText className="h-3 w-3 text-muted-foreground shrink-0" />
                <span className="truncate">{d}</span>
              </button>
            ))}
          </IDESection>

          <IDESection icon={Zap} label="Skills" count={skills.filter((s) => s.enabled).length}>
            <div className="px-2 space-y-1">
              {skills.map((s) => (
                <div key={s.id} className="flex items-center gap-2 rounded-md px-2 py-1.5 hover:bg-accent/50 transition-colors">
                  <div className="min-w-0 flex-1">
                    <p className="text-[11.5px] font-medium truncate leading-tight">{s.name}</p>
                    <p className="text-[10px] text-muted-foreground truncate leading-tight">{s.description}</p>
                  </div>
                  <Switch
                    checked={s.enabled}
                    onCheckedChange={(v) => { setSkills(skills.map((x) => x.id === s.id ? { ...x, enabled: v } : x)); toast(`${s.name} ${v ? "enabled" : "disabled"}`); }}
                  />
                </div>
              ))}
            </div>
          </IDESection>

          <IDESection icon={Activity} label="Activity" count={3}>
            <ul className="px-3.5 space-y-1.5 text-[11px]">
              <li className="flex justify-between gap-2"><span className="truncate"><span className="text-muted-foreground">deployed </span>arvo-landing</span><span className="text-[10px] font-mono text-muted-foreground shrink-0 tabular-nums">2m</span></li>
              <li className="flex justify-between gap-2"><span className="truncate"><span className="text-muted-foreground">completed </span>Design review</span><span className="text-[10px] font-mono text-muted-foreground shrink-0 tabular-nums">1h</span></li>
              <li className="flex justify-between gap-2"><span className="truncate"><span className="text-muted-foreground">uploaded </span>notes.pdf</span><span className="text-[10px] font-mono text-muted-foreground shrink-0 tabular-nums">2h</span></li>
            </ul>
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
    <div className="flex items-center justify-between px-3.5 py-1 text-[11px]">
      <span className="text-muted-foreground">{k}</span>
      <span className="font-mono text-foreground/85 tabular-nums">{v}</span>
    </div>
  );
}
