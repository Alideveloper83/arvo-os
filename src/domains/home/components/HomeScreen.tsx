import { Command } from "lucide-react";
import { useHomeState } from "../hooks/useHomeState";
import { HomeHeader } from "./HomeHeader";
import { HomeComposer } from "./HomeComposer";
import { ContinueWorking } from "./ContinueWorking";
import { TodaysFocus } from "./TodaysFocus";
import { RecentlyOpened } from "./RecentlyOpened";
import { AgentActivity } from "./AgentActivity";
import { HomeTimeline } from "./HomeTimeline";

export function HomeScreen() {
  const s = useHomeState();

  return (
    <div className="mx-auto w-full max-w-[1120px] overflow-x-hidden px-4 sm:px-6 lg:px-8 py-8 space-y-10">
      {/* GREETING + AI INPUT */}
      <section className="relative">
        <div aria-hidden className="pointer-events-none absolute -inset-x-6 -top-4 bottom-8 -z-10 opacity-60">
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,theme(colors.primary/0.12),transparent_60%)]" />
        </div>

        <HomeHeader name={s.name} today={s.today} insight={s.insight} />

        <HomeComposer
          prompt={s.prompt}
          setPrompt={s.setPrompt}
          files={s.files}
          removeFile={s.removeFile}
          dragging={s.dragging}
          setDragging={s.setDragging}
          onDrop={s.onDrop}
          submit={s.submit}
          applyQuickAction={s.applyQuickAction}
          taRef={s.taRef}
        />
      </section>

      <ContinueWorking projects={s.continueWorking} />

      <TodaysFocus focusDone={s.focusDone} focusCompleted={s.focusCompleted} toggleFocus={s.toggleFocus} />

      <RecentlyOpened projects={s.recentlyOpened} />

      <AgentActivity reviewed={s.reviewed} toggleReviewed={s.toggleReviewed} refresh={s.refresh} refreshing={s.refreshing} />

      <HomeTimeline buckets={s.timelineBuckets} />

      <div className="flex items-center justify-center gap-2 pt-2 pb-4 text-[10.5px] text-muted-foreground">
        <Command className="h-3 w-3" />
        <span>Press</span>
        <kbd className="rounded border border-border bg-card px-1.5 py-0.5 font-mono text-[10px]">⌘K</kbd>
        <span>to jump anywhere</span>
      </div>
    </div>
  );
}
