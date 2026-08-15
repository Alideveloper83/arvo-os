import { useWorkspaceState } from "../hooks/useWorkspaceState";
import { ConversationSidebar } from "./ConversationSidebar";
import { WorkspaceHeader } from "./WorkspaceHeader";
import { ChatThread } from "./ChatThread";
import { ArtifactPanel } from "./ArtifactPanel";
import { ContextPanel } from "./ContextPanel";

export function WorkspaceScreen() {
  const {
    conversations, activeId, setActiveId, active, sendMessage,
    artifact, setArtifact, fullscreen, setFullscreen,
    leftOpen, setLeftOpen, rightOpen, setRightOpen,
    model, setModel, mode, setMode,
    isStreaming, activeAgents,
    newChat, renameChat, deleteChat, duplicateChat, archiveChat, copyChatLink, togglePin, continueChat,
  } = useWorkspaceState();

  const ConvListContent = (
    <ConversationSidebar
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
        <WorkspaceHeader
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
        <ChatThread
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
