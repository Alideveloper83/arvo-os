import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import {
  Plus, Search, MessageSquare, Pin, MoreHorizontal, Trash2, Edit3, PinOff, Send, Paperclip,
  Sparkles, Copy, RefreshCw, ThumbsUp, ThumbsDown, Share2, Download, FileText, X,
  Code as CodeIcon, ListChecks, Table as TableIcon, ChevronRight, Maximize2, Minimize2,
  Wand2, Database, Compass, Layout, Folder, Target, Activity, BookOpen, Sparkles as SparklesIcon,
  PanelLeft, PanelRight, Mic,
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
  DropdownMenu, DropdownMenuTrigger, DropdownMenuContent, DropdownMenuItem,
} from "@/components/ui/dropdown-menu";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";
import { toast } from "sonner";
import {
  initialConversations, initialSkills, mockAIReply,
  type Conversation, type Message, type Artifact, type Skill,
} from "@/lib/mock-data";

export const Route = createFileRoute("/_app/workspace")({
  head: () => ({ meta: [{ title: "Workspace — Arvo" }] }),
  component: WorkspacePage,
});

function WorkspacePage() {
  const [conversations, setConversations] = useState<Conversation[]>(initialConversations);
  const [activeId, setActiveId] = useState<string>(initialConversations[0].id);
  const [skills, setSkills] = useState<Skill[]>(initialSkills);
  const [artifact, setArtifact] = useState<Artifact | null>(null);
  const [fullscreen, setFullscreen] = useState(false);
  const [leftOpen, setLeftOpen] = useState(true);
  const [rightOpen, setRightOpen] = useState(true);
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
    setConversations((cs) => [{ id, title: "New chat", pinned: false, updatedAt: "now", messages: [] }, ...cs]);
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
    <ConversationList
      conversations={conversations}
      activeId={activeId}
      onSelect={setActiveId}
      onNew={newChat}
      onRename={renameChat}
      onDelete={deleteChat}
      onTogglePin={togglePin}
    />
  );

  const ContextContent = (
    <ContextPanel skills={skills} setSkills={setSkills} />
  );

  return (
    <div className="flex h-[calc(100vh-3rem)] overflow-hidden">
      {/* Conversation List — fixed 280px */}
      {leftOpen && (
        <div className="hidden md:flex w-[280px] shrink-0 border-r border-border bg-sidebar/40">
          {ConvListContent}
        </div>
      )}

      {/* Chat area — flexible */}
      <div className="flex-1 min-w-0 flex flex-col">
        <ChatHeader
          conversation={active}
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

      {/* Artifact panel — replaces context when open */}
      {artifact && !fullscreen && (
        <div className="hidden lg:flex w-[420px] shrink-0 border-l border-border">
          <ArtifactPanel
            artifact={artifact}
            onClose={() => setArtifact(null)}
            fullscreen={false}
            onToggleFullscreen={() => setFullscreen(true)}
          />
        </div>
      )}

      {/* Context — fixed 320px */}
      {!artifact && rightOpen && (
        <div className="hidden lg:flex w-[320px] shrink-0 border-l border-border bg-sidebar/30">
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

/* ---------- CONVERSATION LIST (280px) ---------- */
function ConversationList({
  conversations, activeId, onSelect, onNew, onRename, onDelete, onTogglePin,
}: {
  conversations: Conversation[]; activeId: string;
  onSelect: (id: string) => void; onNew: () => void;
  onRename: (id: string) => void; onDelete: (id: string) => void; onTogglePin: (id: string) => void;
}) {
  const [q, setQ] = useState("");
  const filtered = conversations.filter((c) => c.title.toLowerCase().includes(q.toLowerCase()));
  const pinned = filtered.filter((c) => c.pinned);
  const recent = filtered.filter((c) => !c.pinned);

  return (
    <div className="flex h-full w-full flex-col">
      <div className="p-3 space-y-2 border-b border-border">
        <Button size="sm" className="h-8 w-full gap-1.5 justify-start" onClick={onNew}>
          <Plus className="h-3.5 w-3.5" /> New chat
        </Button>
        <div className="relative">
          <Search className="absolute left-2.5 top-1/2 h-3 w-3 -translate-y-1/2 text-muted-foreground" />
          <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search chats…" className="h-8 pl-7 text-xs" />
        </div>
      </div>
      <ScrollArea className="flex-1">
        <div className="p-2 space-y-4">
          {pinned.length > 0 && <ConvSection title="Pinned" items={pinned} activeId={activeId} onSelect={onSelect} onRename={onRename} onDelete={onDelete} onTogglePin={onTogglePin} />}
          {recent.length > 0 && <ConvSection title="Recent" items={recent} activeId={activeId} onSelect={onSelect} onRename={onRename} onDelete={onDelete} onTogglePin={onTogglePin} />}
          {filtered.length === 0 && <div className="p-6 text-center text-xs text-muted-foreground">No matching chats</div>}
        </div>
      </ScrollArea>
    </div>
  );
}

function ConvSection({
  title, items, activeId, onSelect, onRename, onDelete, onTogglePin,
}: {
  title: string; items: Conversation[]; activeId: string;
  onSelect: (id: string) => void; onRename: (id: string) => void; onDelete: (id: string) => void; onTogglePin: (id: string) => void;
}) {
  return (
    <div className="space-y-1">
      <div className="px-2 py-1 text-[10px] uppercase tracking-wider text-muted-foreground/70 font-medium flex items-center gap-1">
        {title === "Pinned" && <Pin className="h-2.5 w-2.5" />}
        {title}
      </div>
      <div className="space-y-0.5">
        {items.map((c) => {
          const active = c.id === activeId;
          return (
            <div
              key={c.id}
              className={`group relative flex items-center gap-2 rounded-md pl-2 pr-1 h-[44px] text-xs cursor-pointer transition-colors ${
                active
                  ? "bg-primary/10 text-foreground"
                  : "hover:bg-accent/60 text-foreground/85"
              }`}
              onClick={() => onSelect(c.id)}
            >
              {active && <span className="absolute left-0 top-2 bottom-2 w-0.5 rounded-r bg-primary" aria-hidden />}
              <MessageSquare className={`h-3.5 w-3.5 shrink-0 ${active ? "text-primary" : "text-muted-foreground"}`} />
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1.5">
                  <p className="truncate font-medium leading-tight">{c.title}</p>
                  {c.pinned && title !== "Pinned" && <Pin className="h-2.5 w-2.5 shrink-0 text-muted-foreground" />}
                </div>
                {c.preview && (
                  <p className="truncate text-[10.5px] text-muted-foreground leading-tight mt-0.5">{c.preview}</p>
                )}
              </div>
              <span className="text-[10px] text-muted-foreground font-mono shrink-0 group-hover:opacity-0 transition-opacity tabular-nums">{c.updatedAt}</span>
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <button
                    onClick={(e) => { e.stopPropagation(); }}
                    className="absolute right-1 top-1/2 -translate-y-1/2 grid h-6 w-6 place-items-center rounded opacity-0 group-hover:opacity-100 hover:bg-background/50 transition-opacity"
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

/* ---------- CHAT ---------- */
function ChatHeader({
  conversation, leftOpen, rightOpen, onToggleLeft, onToggleRight, mobileLeft, mobileRight,
}: {
  conversation: Conversation;
  leftOpen: boolean; rightOpen: boolean;
  onToggleLeft: () => void; onToggleRight: () => void;
  mobileLeft: React.ReactNode; mobileRight: React.ReactNode;
}) {
  return (
    <div className="flex items-center justify-between border-b border-border px-3 sm:px-4 h-12 shrink-0 bg-background/60 backdrop-blur-sm">
      <div className="flex items-center gap-1.5 min-w-0">
        {/* Mobile chats */}
        <Sheet>
          <SheetTrigger asChild>
            <Button variant="ghost" size="icon" className="h-7 w-7 md:hidden"><MessageSquare className="h-3.5 w-3.5" /></Button>
          </SheetTrigger>
          <SheetContent side="left" className="p-0 w-[280px]">{mobileLeft}</SheetContent>
        </Sheet>
        {/* Desktop toggle */}
        <Button variant="ghost" size="icon" className="h-7 w-7 hidden md:inline-flex" onClick={onToggleLeft} title={leftOpen ? "Hide chats" : "Show chats"}>
          <PanelLeft className="h-3.5 w-3.5" />
        </Button>
        <div className="min-w-0 ml-1 flex items-center gap-2">
          <h2 className="truncate text-sm font-medium">{conversation.title}</h2>
          {conversation.pinned && <Pin className="h-3 w-3 text-muted-foreground shrink-0" />}
        </div>
      </div>
      <div className="flex items-center gap-1.5">
        <span className="hidden sm:inline-flex items-center gap-1 text-[10px] text-muted-foreground">
          <span className="h-1.5 w-1.5 rounded-full bg-success animate-pulse" />
          {conversation.updatedAt}
        </span>
        <Badge variant="secondary" className="text-[10px] hidden sm:inline-flex h-5">Claude Sonnet 4</Badge>
        <Sheet>
          <SheetTrigger asChild>
            <Button variant="ghost" size="icon" className="h-7 w-7 lg:hidden"><PanelRight className="h-3.5 w-3.5" /></Button>
          </SheetTrigger>
          <SheetContent side="right" className="p-0 w-[320px]">{mobileRight}</SheetContent>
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
        <div className="mx-auto max-w-[760px] px-4 sm:px-6 py-6 space-y-7">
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

      <div className="border-t border-border bg-background/80 backdrop-blur-sm p-3 sm:p-4 shrink-0">
        <div className="mx-auto max-w-[760px]">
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
              className="min-h-[72px] resize-none border-0 bg-transparent px-3.5 pt-3 pb-10 text-sm focus-visible:ring-0"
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
          <p className="mt-1.5 text-center text-[10px] text-muted-foreground">Arvo can make mistakes. Verify important info.</p>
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
        <div className="text-[14px] whitespace-pre-wrap leading-[1.65] text-foreground/90">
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

/* ---------- CONTEXT PANEL (320px) ---------- */
function ContextPanel({ skills, setSkills }: { skills: Skill[]; setSkills: (s: Skill[]) => void }) {
  return (
    <div className="flex h-full w-full flex-col">
      <div className="px-4 py-3 border-b border-border shrink-0">
        <p className="text-[10px] uppercase tracking-wider text-muted-foreground font-mono">Context</p>
        <p className="text-sm font-medium mt-0.5">Arvo Platform</p>
      </div>
      <ScrollArea className="flex-1">
        <div className="p-4 space-y-5">
          <CtxSection icon={Folder} title="Project Context">
            <div className="rounded-lg border border-border bg-card p-3">
              <div className="flex items-center gap-2">
                <span className="text-base">🧠</span>
                <div className="min-w-0">
                  <p className="text-xs font-medium truncate">Arvo Platform</p>
                  <p className="text-[10px] text-muted-foreground truncate">Core OS — agents, workspace, builder</p>
                </div>
              </div>
              <div className="mt-3 space-y-1.5">
                <div className="flex justify-between text-[10px] text-muted-foreground">
                  <span>Progress</span><span className="font-mono">68%</span>
                </div>
                <Progress value={68} className="h-1" />
              </div>
            </div>
          </CtxSection>

          <CtxSection icon={Target} title="Project Goals">
            <ul className="space-y-1 text-[11.5px] text-foreground/85">
              <li className="flex gap-2"><span className="mt-1.5 h-1 w-1 rounded-full bg-primary shrink-0" /> Ship Builder Workspace v1</li>
              <li className="flex gap-2"><span className="mt-1.5 h-1 w-1 rounded-full bg-primary shrink-0" /> Reduce onboarding to {"<"}2 min</li>
              <li className="flex gap-2"><span className="mt-1.5 h-1 w-1 rounded-full bg-primary shrink-0" /> Hit 100 active builders</li>
            </ul>
          </CtxSection>

          <CtxSection icon={FileText} title="Connected Documents">
            {["arvo-prd.md", "research-notes.pdf", "brand-guidelines.docx"].map((d) => (
              <button key={d} className="w-full flex items-center gap-2 rounded-md px-2 py-1.5 text-left text-[11.5px] hover:bg-accent transition-colors">
                <FileText className="h-3 w-3 text-muted-foreground shrink-0" />
                <span className="truncate">{d}</span>
              </button>
            ))}
          </CtxSection>

          <CtxSection icon={Activity} title="Recent Activity">
            <ul className="space-y-1.5 text-[11px]">
              <li className="flex justify-between gap-2"><span className="truncate"><span className="text-muted-foreground">deployed </span>arvo-landing</span><span className="text-[10px] font-mono text-muted-foreground shrink-0">2m</span></li>
              <li className="flex justify-between gap-2"><span className="truncate"><span className="text-muted-foreground">completed </span>Design review</span><span className="text-[10px] font-mono text-muted-foreground shrink-0">1h</span></li>
              <li className="flex justify-between gap-2"><span className="truncate"><span className="text-muted-foreground">uploaded </span>notes.pdf</span><span className="text-[10px] font-mono text-muted-foreground shrink-0">2h</span></li>
            </ul>
          </CtxSection>

          <CtxSection icon={SparklesIcon} title="Active Skills">
            <div className="space-y-1.5">
              {skills.map((s) => (
                <div key={s.id} className="flex items-center gap-2 rounded-md border border-border bg-card px-2.5 py-2">
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-medium truncate">{s.name}</p>
                    <p className="text-[10px] text-muted-foreground truncate">{s.description}</p>
                  </div>
                  <Switch checked={s.enabled} onCheckedChange={(v) => { setSkills(skills.map((x) => x.id === s.id ? { ...x, enabled: v } : x)); toast(`${s.name} ${v ? "enabled" : "disabled"}`); }} />
                </div>
              ))}
            </div>
          </CtxSection>

          <CtxSection icon={BookOpen} title="Current Resources">
            <div className="grid grid-cols-2 gap-1.5 text-[10.5px]">
              <div className="rounded border border-border bg-card p-2">
                <p className="text-muted-foreground">Tokens</p>
                <p className="font-mono font-medium mt-0.5">12.4k / 200k</p>
              </div>
              <div className="rounded border border-border bg-card p-2">
                <p className="text-muted-foreground">Cost</p>
                <p className="font-mono font-medium mt-0.5">$0.18</p>
              </div>
            </div>
          </CtxSection>
        </div>
      </ScrollArea>
    </div>
  );
}

function CtxSection({ icon: Icon, title, children }: { icon: typeof Folder; title: string; children: React.ReactNode }) {
  return (
    <div>
      <div className="flex items-center gap-1.5 mb-2">
        <Icon className="h-3 w-3 text-muted-foreground" />
        <h4 className="text-[10px] uppercase tracking-wider text-muted-foreground font-medium">{title}</h4>
      </div>
      <div className="space-y-1">{children}</div>
    </div>
  );
}
