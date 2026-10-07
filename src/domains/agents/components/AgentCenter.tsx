import { AgentWorkspace } from "./AgentWorkspace";

/** Global `/agents` — the Agent Command Center across every scope. */
export function AgentCenter() {
  return (
    <AgentWorkspace
      grouped
      container="global"
      title="Agent Center"
      subtitle="Your AI workforce across ArVO."
    />
  );
}
