import { PageHeader } from "@/shared/components/page-header";
import { usePersistedState } from "@/shared/hooks/use-persisted-state";
import { storageKeys } from "@/infrastructure/persistence";
import { sections } from "../data/settings.nav";
import type { SectionId } from "../types/settings.types";
import { GeneralSection } from "./sections/GeneralSection";
import { AppearanceSection } from "./sections/AppearanceSection";
import { AISection } from "./sections/AISection";
import { BuilderSection } from "./sections/BuilderSection";
import { NotificationsSection } from "./sections/NotificationsSection";
import { KeyboardSection } from "./sections/KeyboardSection";
import { ConnectionsSection } from "./sections/ConnectionsSection";
import { AboutSection } from "./sections/AboutSection";

export function SettingsScreen() {
  const [active, setActive] = usePersistedState<SectionId>(storageKeys.settings.tab, "general");

  return (
    <div>
      <PageHeader title="Settings" description="Tune Arvo to your workflow." />
      <div className="grid grid-cols-12">
        <aside className="col-span-12 md:col-span-3 lg:col-span-2 border-b md:border-b-0 md:border-r border-border p-3 md:sticky md:top-12 md:self-start">
          <div className="grid grid-cols-4 md:grid-cols-1 gap-0.5">
            {sections.map((s) => (
              <button
                key={s.id}
                onClick={() => setActive(s.id)}
                className={`w-full flex items-center gap-2 px-2 py-2 rounded-md text-xs transition-colors focus-visible:ring-2 focus-visible:ring-ring/60 focus-visible:outline-none ${
                  active === s.id ? "bg-accent text-foreground" : "text-muted-foreground hover:bg-accent/50 hover:text-foreground"
                }`}
              >
                <s.icon className="h-3.5 w-3.5 shrink-0" />
                <span className="truncate">{s.label}</span>
              </button>
            ))}
          </div>
        </aside>

        <section className="col-span-12 md:col-span-9 lg:col-span-10 p-4 sm:p-6 max-w-3xl">
          {active === "general" && <GeneralSection />}
          {active === "appearance" && <AppearanceSection />}
          {active === "ai" && <AISection />}
          {active === "builder" && <BuilderSection />}
          {active === "notifications" && <NotificationsSection />}
          {active === "keyboard" && <KeyboardSection />}
          {active === "connections" && <ConnectionsSection />}
          {active === "about" && <AboutSection />}
        </section>
      </div>
    </div>
  );
}
