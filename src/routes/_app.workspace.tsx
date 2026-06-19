import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  Plus, Search, MessageSquare, Pin, MoreHorizontal, Trash2, Edit3, PinOff, Send, Paperclip,
  Sparkles, Copy, RefreshCw, ThumbsUp, ThumbsDown, Share2, Download, FileText, X, Check,
  Code as CodeIcon, ListChecks, Table as TableIcon, ChevronRight, Maximize2, Minimize2,
  Brain, Wand2, Database, Compass, Layout, BookOpen,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import {
  ResizablePanelGroup, ResizablePanel, ResizableHandle,
} from "@/components/ui/resizable";
import {
  DropdownMenu, DropdownMenuTrigger, DropdownMenuContent, DropdownMenuItem,
} from "@/components/ui/dropdown-menu";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";
import { toast } from "sonner";
import {
  initialConversations, initialMemory, initialSkills, aiSuggestions, mockAIReply,
  type Conversation, type Message, type Artifact, type MemoryItem, type Skill,
} from "@/lib/mock-data";

export const Route = createFileRoute("/_app/workspace")({
  head: () => ({ meta: [{ title: "Workspace — Arvo" }] }),
  component: WorkspacePage,
});

function WorkspacePage() {
  const [conversations, setConversations] = useState<Conversation[]>(initialConversations);
  const [activeId, setActiveId] = useState<string>(initialConversations[0].id);
  const [memory, setMemory] = useState<MemoryItem[]>(initialMemory);
  const [skills, setSkills] = useState<Skill[]>(initialSkills);
  const [artifact, setArtifact] = useState<Artifact | null>(null);
  const [fullscreen, setFullscreen] = useState(false);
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
    updateConv(activeId, (c) => ({ ...c, messages: [...c.messages, userMsg], updatedAt: "now" }));

    // streaming mock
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
    if (next?.trim()) {
      updateConv(id, (c) => ({ ...c, title: next.trim() }));
      toast("Chat renamed");
    }
  };

  const deleteChat = (id: string) => {
    setConversations((cs) => cs.filter((c) => c.id !== id));
    if (id === activeId) {
      const next = conversations.find((c) => c.id !== id);
      if (next) setActiveId(next.id);
    }
    toast("Chat deleted");
  };

  const togglePin = (id: string) => {
    updateConv(id, (c) => ({ ...c, pinned: !c.pinned }));
  };

  const openArtifact = (a: Artifact) => setArtifact(a);

  return (
    <div className="h-[calc(100vh-3rem)] overflow-hidden">
      <ResizablePanelGroup orientation="horizontal">
        {/* LEFT */}
        <ResizablePanel defaultSize={20} minSize={15} maxSize={30} className="hidden md:block">
          <LeftPanel
            conversations={conversations}
            activeId={activeId}
            onSelect={setActiveId}
            onNew={newChat}
            onRename={renameChat}
            onDelete={deleteChat}
            onTogglePin={togglePin}
          />
        </ResizablePanel>
        <ResizableHandle withHandle className="hidden md:flex" />

        {/* CENTER */}
        <ResizablePanel defaultSize={artifact ? 50 : 60}>
          <CenterPanel
            conversation={active}
            onSend={sendMessage}
            onOpenArtifact={openArtifact}
            onMobileToggleLeft={() => {}}
          />
        </ResizablePanel>

        {/* ARTIFACT */}
        {artifact && (
          <>
            <ResizableHandle withHandle />
            <ResizablePanel defaultSize={30} minSize={20}>
              <ArtifactPanel
                artifact={artifact}
                onClose={() => setArtifact(null)}
                fullscreen={fullscreen}
                onToggleFullscreen={() => setFullscreen((f) => !f)}
              />
            </ResizablePanel>
          </>
        )}

        {/* RIGHT */}
        {!artifact && (
          <>
            <ResizableHandle withHandle className="hidden lg:flex" />
            <ResizablePanel defaultSize={22} minSize={18} maxSize={32} className="hidden lg:block">
              <RightPanel
                memory={memory}
                setMemory={setMemory}
                skills={skills}
                setSkills={setSkills}
                onSuggestion={(s) => sendMessage(s)}
              />
            </ResizablePanel>
          </>
        )}
      </ResizablePanelGroup>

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

/* ---------- LEFT PANEL ---------- */
function LeftPanel({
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
    <div className="flex h-full flex-col border-r border-border bg-sidebar/50">
      <div className="p-3 space-y-2 border-b border-border">
        <Button size="sm" className="h-8 w-full gap-1.5 justify-start" onClick={onNew}>
          <Plus className="h-3.5 w-3.5" /> New chat
        </Button>
        <div className="relative">
          <Search className="absolute left-2.5 top-1/2 h-3 w-3 -translate-y-1/2 text-muted-foreground" />
          <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search chats..." className="h-7 pl-7 text-xs" />
        </div>
      </div>
      <ScrollArea className="flex-1">
        <div className="p-2 space-y-3">
          {pinned.length > 0 && (
            <ConvSection title="Pinned" items={pinned} activeId={activeId} onSelect={onSelect} onRename={onRename} onDelete={onDelete} onTogglePin={onTogglePin} />
          )}
          {recent.length > 0 && (
            <ConvSection title="Recent" items={recent} activeId={activeId} onSelect={onSelect} onRename={onRename} onDelete={onDelete} onTogglePin={onTogglePin} />
          )}
          {filtered.length === 0 && (
            <div className="p-6 text-center text-xs text-muted-foreground">No matching chats</div>
          )}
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
    <div>
      <div className="px-2 py-1 text-[10px] uppercase tracking-wider text-muted-foreground">{title}</div>
      <div className="space-y-0.5">
        {items.map((c) => (
          <div
            key={c.id}
            className={`group flex items-center gap-2 rounded-md px-2 py-1.5 text-xs transition-colors ${c.id === activeId ? "bg-accent" : "hover:bg-accent/50"}`}
          >
            <button onClick={() => onSelect(c.id)} className="flex flex-1 min-w-0 items-center gap-2 text-left">
              <MessageSquare className="h-3 w-3 text-muted-foreground shrink-0" />
              <div className="min-w-0 flex-1">
                <p className="truncate">{c.title}</p>
                <p className="text-[10px] text-muted-foreground">{c.updatedAt}</p>
              </div>
            </button>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button className="opacity-0 group-hover:opacity-100 p-0.5 rounded hover:bg-background/50">
                  <MoreHorizontal className="h-3 w-3" />
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-40">
                <DropdownMenuItem onClick={() => onTogglePin(c.id)}>
                  {c.pinned ? <><PinOff className="mr-2 h-3.5 w-3.5" /> Unpin</> : <><Pin className="mr-2 h-3.5 w-3.5" /> Pin</>}
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => onRename(c.id)}>
                  <Edit3 className="mr-2 h-3.5 w-3.5" /> Rename
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => onDelete(c.id)} className="text-destructive focus:text-destructive">
                  <Trash2 className="mr-2 h-3.5 w-3.5" /> Delete
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        ))}
      </div>
    </div>
  );
}

/* ---------- CENTER PANEL ---------- */
function CenterPanel({
  conversation, onSend, onOpenArtifact,
}: {
  conversation: Conversation;
  onSend: (text: string, attachments?: Message["attachments"]) => void;
  onOpenArtifact: (a: Artifact) => void;
  onMobileToggleLeft: () => void;
}) {
  const [input, setInput] = useState("");
  const [attachments, setAttachments] = useState<Message["attachments"]>([]);
  const fileRef = useRef<HTMLInputElement>(null);
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [conversation.messages]);

  const submit = () => {
    if (!input.trim() && (!attachments || attachments.length === 0)) return;
    onSend(input.trim() || "Uploaded file", attachments);
    setInput("");
    setAttachments([]);
  };

  const onFiles = (files: FileList | null) => {
    if (!files) return;
    const next = Array.from(files).map((f) => ({
      name: f.name,
      size: `${(f.size / 1024).toFixed(1)} KB`,
      type: f.type || "file",
    }));
    setAttachments((a) => [...(a || []), ...next]);
    toast.success(`${next.length} file${next.length > 1 ? "s" : ""} attached`);
  };

  const lastMessage = conversation.messages[conversation.messages.length - 1];
  const isStreaming = lastMessage?.role === "assistant" && lastMessage.content.length < mockAIReply(conversation.messages[conversation.messages.length - 2]?.content || "").length;

  return (
    <div className="flex h-full flex-col bg-background">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-border px-4 h-11">
        <div className="flex items-center gap-2 min-w-0">
          <Sheet>
            <SheetTrigger asChild>
              <Button variant="ghost" size="icon" className="h-7 w-7 md:hidden"><MessageSquare className="h-3.5 w-3.5" /></Button>
            </SheetTrigger>
            <SheetContent side="left" className="p-0 w-72">
              {/* Mobile left panel reuse */}
              <div className="h-full">
                <iframe title="chats" className="hidden" />
              </div>
            </SheetContent>
          </Sheet>
          <h2 className="truncate text-sm font-medium">{conversation.title}</h2>
        </div>
        <div className="flex items-center gap-1">
          <Badge variant="secondary" className="text-[10px]">Claude Sonnet 4</Badge>
        </div>
      </div>

      {/* Messages */}
      <ScrollArea className="flex-1">
        <div className="mx-auto max-w-3xl px-4 py-6 space-y-6">
          {conversation.messages.length === 0 && <EmptyChat onPick={(p) => setInput(p)} />}
          {conversation.messages.map((m) => (
            <MessageBubble key={m.id} message={m} onOpenArtifact={onOpenArtifact} streaming={m.id === lastMessage?.id && isStreaming} onRegenerate={() => onSend(conversation.messages[conversation.messages.indexOf(m) - 1]?.content || "")} />
          ))}
          <div ref={endRef} />
        </div>
      </ScrollArea>

      {/* Composer */}
      <div className="border-t border-border bg-background p-3">
        <div className="mx-auto max-w-3xl">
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
          <div className="relative rounded-2xl border border-border bg-card focus-within:border-primary/50 transition-colors">
            <Textarea
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); submit(); } }}
              placeholder="Message Arvo..."
              className="min-h-[68px] resize-none border-0 bg-transparent px-3 pt-3 pb-10 text-sm focus-visible:ring-0"
            />
            <div className="absolute inset-x-2 bottom-2 flex items-center justify-between">
              <input ref={fileRef} type="file" multiple className="hidden" onChange={(e) => onFiles(e.target.files)} />
              <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => fileRef.current?.click()}>
                <Paperclip className="h-3.5 w-3.5" />
              </Button>
              <Button size="icon" className="h-7 w-7" onClick={submit} disabled={!input.trim() && (!attachments || attachments.length === 0)}>
                <Send className="h-3.5 w-3.5" />
              </Button>
            </div>
          </div>
          <p className="mt-1.5 text-center text-[10px] text-muted-foreground">Arvo can make mistakes. Verify important info.</p>
        </div>
      </div>
    </div>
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
    <div className="py-12 text-center space-y-6">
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
                  <FileText className="h-3 w-3" />
                  {a.name}
                </div>
              ))}
            </div>
          )}
          <p className="whitespace-pre-wrap">{message.content}</p>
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
        <div className="text-sm whitespace-pre-wrap leading-relaxed">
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

/* ---------- ARTIFACT PANEL ---------- */
function ArtifactPanel({ artifact, onClose, fullscreen, onToggleFullscreen }: {
  artifact: Artifact; onClose: () => void; fullscreen: boolean; onToggleFullscreen: () => void;
}) {
  const [mode, setMode] = useState<"preview" | "expand">("preview");

  return (
    <div className="flex h-full flex-col bg-card border-l border-border">
      <div className="flex items-center justify-between border-b border-border px-4 h-11">
        <div className="flex items-center gap-2 min-w-0">
          <div className="grid h-6 w-6 place-items-center rounded bg-primary/15">
            <FileText className="h-3.5 w-3.5 text-primary" />
          </div>
          <h3 className="truncate text-sm font-medium">{artifact.title}</h3>
        </div>
        <div className="flex items-center gap-0.5">
          <Button variant="ghost" size="sm" className="h-7 text-[11px]" onClick={() => setMode(mode === "preview" ? "expand" : "preview")}>
            {mode === "preview" ? "Expand" : "Preview"}
          </Button>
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
        <div className={`prose prose-sm prose-invert max-w-none p-6 ${mode === "expand" ? "text-base" : ""}`}>
          <pre className="whitespace-pre-wrap font-sans text-sm leading-relaxed bg-transparent p-0 m-0">{artifact.body}</pre>
        </div>
      </ScrollArea>
    </div>
  );
}

/* ---------- RIGHT PANEL ---------- */
function RightPanel({ memory, setMemory, skills, setSkills, onSuggestion }: {
  memory: MemoryItem[]; setMemory: (m: MemoryItem[]) => void;
  skills: Skill[]; setSkills: (s: Skill[]) => void;
  onSuggestion: (s: string) => void;
}) {
  return (
    <div className="flex h-full flex-col border-l border-border bg-sidebar/30">
      <ScrollArea className="flex-1">
        <div className="p-4 space-y-6">
          {/* Project */}
          <Section icon={BookOpen} title="Current project">
            <div className="rounded-lg border border-border bg-card p-3">
              <p className="text-sm font-medium">Arvo Platform</p>
              <p className="text-[11px] text-muted-foreground mt-0.5">Core OS — agents, workspace, builder</p>
              <div className="mt-2 flex items-center gap-2 text-[10px] text-muted-foreground font-mono">
                <span className="h-1.5 w-1.5 rounded-full bg-success" /> Active · 68% complete
              </div>
            </div>
          </Section>

          {/* Memory */}
          <Section icon={Brain} title="Memory" action={
            <button onClick={() => setMemory([...memory, { id: crypto.randomUUID(), label: "New", value: "Click to edit" }])} className="text-muted-foreground hover:text-foreground">
              <Plus className="h-3 w-3" />
            </button>
          }>
            <div className="space-y-1.5">
              {memory.map((m) => (
                <MemoryRow key={m.id} item={m}
                  onChange={(v) => setMemory(memory.map((x) => x.id === m.id ? { ...x, value: v } : x))}
                  onDelete={() => { setMemory(memory.filter((x) => x.id !== m.id)); toast("Memory removed"); }}
                />
              ))}
            </div>
          </Section>

          {/* Skills */}
          <Section icon={Sparkles} title="Active skills">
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
          </Section>

          {/* Suggestions */}
          <Section icon={Wand2} title="AI suggestions">
            <div className="space-y-1">
              {aiSuggestions.map((s) => (
                <button key={s} onClick={() => onSuggestion(s)} className="w-full flex items-center justify-between rounded-md border border-border bg-card px-2.5 py-2 text-left text-xs hover:border-primary/40 transition-colors group">
                  <span>{s}</span>
                  <ChevronRight className="h-3 w-3 text-muted-foreground group-hover:text-foreground" />
                </button>
              ))}
            </div>
          </Section>

          {/* Recent docs */}
          <Section icon={FileText} title="Recent documents">
            <div className="space-y-1">
              {["research-notes.pdf", "brand-guidelines.docx", "competitive-analysis.md"].map((d) => (
                <button key={d} className="w-full flex items-center gap-2 rounded-md px-2 py-1.5 text-left text-xs hover:bg-accent transition-colors">
                  <FileText className="h-3 w-3 text-muted-foreground" />
                  <span className="truncate">{d}</span>
                </button>
              ))}
            </div>
          </Section>
        </div>
      </ScrollArea>
    </div>
  );
}

function Section({ icon: Icon, title, action, children }: { icon: typeof Brain; title: string; action?: React.ReactNode; children: React.ReactNode }) {
  return (
    <div>
      <div className="flex items-center justify-between mb-2">
        <div className="flex items-center gap-1.5">
          <Icon className="h-3 w-3 text-muted-foreground" />
          <h4 className="text-[10px] uppercase tracking-wider text-muted-foreground font-medium">{title}</h4>
        </div>
        {action}
      </div>
      {children}
    </div>
  );
}

function MemoryRow({ item, onChange, onDelete }: { item: MemoryItem; onChange: (v: string) => void; onDelete: () => void }) {
  const [editing, setEditing] = useState(false);
  const [val, setVal] = useState(item.value);
  return (
    <div className="group rounded-md border border-border bg-card px-2.5 py-2">
      <div className="flex items-center justify-between gap-2">
        <p className="text-[10px] uppercase tracking-wider text-muted-foreground">{item.label}</p>
        <div className="flex gap-0.5 opacity-0 group-hover:opacity-100 transition-opacity">
          {editing ? (
            <button onClick={() => { onChange(val); setEditing(false); }} className="p-0.5 rounded hover:bg-accent"><Check className="h-3 w-3 text-success" /></button>
          ) : (
            <button onClick={() => setEditing(true)} className="p-0.5 rounded hover:bg-accent"><Edit3 className="h-3 w-3" /></button>
          )}
          <button onClick={onDelete} className="p-0.5 rounded hover:bg-accent text-destructive"><Trash2 className="h-3 w-3" /></button>
        </div>
      </div>
      {editing ? (
        <Input value={val} onChange={(e) => setVal(e.target.value)} className="mt-1 h-6 text-xs" />
      ) : (
        <p className="text-xs mt-0.5">{item.value}</p>
      )}
    </div>
  );
}
