import { createFileRoute } from "@tanstack/react-router";
import { PageHeader } from "@/components/app-shell";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Bot, Sparkles, Paperclip, Send, Plus, MessageSquare, Zap, Code, Search, FileText } from "lucide-react";

export const Route = createFileRoute("/_app/assistant")({
  head: () => ({ meta: [{ title: "AI Assistant — Arvo" }] }),
  component: AssistantPage,
});

const conversations = [
  { title: "Refactor agent runtime", time: "2m" },
  { title: "Draft Q3 OKRs", time: "1h" },
  { title: "Compare vector DBs", time: "3h" },
  { title: "Weekly review summary", time: "Yesterday" },
  { title: "Onboarding copy ideas", time: "2d" },
];

const suggestions = [
  { icon: Code, title: "Explain this codebase", text: "Walk through the architecture and key modules." },
  { icon: FileText, title: "Summarize my notes", text: "Synthesize the last 7 days of knowledge captures." },
  { icon: Search, title: "Research a topic", text: "Search the web and cite sources." },
  { icon: Zap, title: "Automate a workflow", text: "Turn a repetitive task into an agent." },
];

function AssistantPage() {
  return (
    <div className="flex h-[calc(100vh-3rem)]">
      {/* Conversations sidebar */}
      <aside className="hidden md:flex w-64 flex-col border-r border-border bg-sidebar/50">
        <div className="p-3 border-b border-border">
          <Button size="sm" className="w-full h-8 gap-1.5 justify-start"><Plus className="h-3.5 w-3.5" /> New chat</Button>
        </div>
        <div className="flex-1 overflow-y-auto p-2 space-y-0.5">
          <div className="px-2 py-1.5 text-[10px] uppercase tracking-wider text-muted-foreground">Recent</div>
          {conversations.map((c, i) => (
            <button key={i} className={`w-full text-left rounded-md px-2 py-2 text-xs transition-colors flex items-start gap-2 ${i === 0 ? "bg-accent" : "hover:bg-accent/50"}`}>
              <MessageSquare className="h-3 w-3 mt-0.5 text-muted-foreground shrink-0" />
              <div className="flex-1 min-w-0">
                <p className="truncate">{c.title}</p>
                <p className="text-[10px] text-muted-foreground mt-0.5">{c.time}</p>
              </div>
            </button>
          ))}
        </div>
      </aside>

      {/* Chat */}
      <div className="flex-1 flex flex-col min-w-0">
        <PageHeader
          title="AI Assistant"
          description="Powered by Arvo Agent · Connected to your workspace"
          actions={<Badge variant="secondary" className="text-[10px] gap-1"><span className="h-1.5 w-1.5 rounded-full bg-success" /> Online</Badge>}
        />

        <div className="flex-1 overflow-y-auto px-6 py-8">
          <div className="max-w-2xl mx-auto space-y-6">
            {/* Greeting */}
            <div className="text-center py-8">
              <div className="mx-auto grid h-12 w-12 place-items-center rounded-2xl bg-gradient-to-br from-primary to-primary/40 shadow-glow mb-4">
                <Sparkles className="h-5 w-5 text-primary-foreground" />
              </div>
              <h2 className="text-2xl font-semibold tracking-tight">How can I help today?</h2>
              <p className="mt-1 text-sm text-muted-foreground">I can act across your projects, tasks, and knowledge.</p>
            </div>

            {/* Suggestions grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {suggestions.map((s) => (
                <button key={s.title} className="text-left rounded-xl border border-border bg-card p-4 hover:border-foreground/20 hover:bg-accent/30 transition-all group">
                  <s.icon className="h-4 w-4 text-primary" />
                  <p className="mt-2 text-sm font-medium">{s.title}</p>
                  <p className="text-xs text-muted-foreground mt-0.5">{s.text}</p>
                </button>
              ))}
            </div>

            {/* Sample messages */}
            <div className="space-y-5 pt-4">
              <div className="flex gap-3">
                <Avatar className="h-7 w-7 shrink-0"><AvatarFallback className="text-[10px] bg-muted">AK</AvatarFallback></Avatar>
                <div className="flex-1 pt-1">
                  <p className="text-sm">Summarize what I worked on this week.</p>
                </div>
              </div>
              <div className="flex gap-3">
                <div className="h-7 w-7 shrink-0 grid place-items-center rounded-full bg-gradient-to-br from-primary to-primary/40">
                  <Bot className="h-3.5 w-3.5 text-primary-foreground" />
                </div>
                <div className="flex-1 pt-1 space-y-2">
                  <p className="text-sm leading-relaxed">
                    This week you shipped <span className="font-medium">17 tasks</span> across <span className="font-medium">4 projects</span>.
                    Major wins: the Arvo landing v2 hero, agent retry logic, and the knowledge embeddings pipeline.
                  </p>
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    <Badge variant="outline" className="text-[10px]">17 tasks done</Badge>
                    <Badge variant="outline" className="text-[10px]">4 projects</Badge>
                    <Badge variant="outline" className="text-[10px]">26h focus</Badge>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Input */}
        <div className="border-t border-border p-4 bg-background">
          <div className="max-w-2xl mx-auto">
            <div className="relative rounded-xl border border-border bg-card focus-within:border-foreground/30 transition-colors">
              <textarea
                placeholder="Message Arvo Agent..."
                rows={2}
                className="w-full resize-none bg-transparent px-4 py-3 text-sm outline-none placeholder:text-muted-foreground"
              />
              <div className="flex items-center justify-between px-2 pb-2">
                <div className="flex items-center gap-1">
                  <Button variant="ghost" size="icon" className="h-7 w-7"><Paperclip className="h-3.5 w-3.5" /></Button>
                  <Badge variant="secondary" className="text-[10px] font-mono">arvo-1.0</Badge>
                </div>
                <Button size="sm" className="h-7 gap-1.5"><Send className="h-3 w-3" /> Send</Button>
              </div>
            </div>
            <p className="text-center text-[10px] text-muted-foreground mt-2">Arvo Agent can make mistakes. Verify important info.</p>
          </div>
        </div>
      </div>
    </div>
  );
}
