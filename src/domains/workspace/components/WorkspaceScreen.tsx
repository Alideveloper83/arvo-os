import { useEffect, useState } from "react";
import { useWorkspaceState } from "../hooks/useWorkspaceState";
import { ConversationSidebar } from "./ConversationSidebar";
import { WorkspaceHeader } from "./WorkspaceHeader";
import { ChatThread } from "./ChatThread";
import { ChatRenameDialog } from "./ChatRenameDialog";
import { ArtifactPanel } from "./ArtifactPanel";
import { ContextPanel } from "./ContextPanel";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/shared/ui/alert-dialog";
import type { Conversation } from "../types/workspace.types";

/**
 * One screen, two contexts: mounted without `projectId` it is the global
 * Workspace (all chats, project chats clearly labelled); mounted with one it
 * is that project's Workspace (only its chats, new chats carry the id).
 * Both read the same authoritative conversation store.
 */
export function WorkspaceScreen({ projectId }: { projectId?: string }) {
  const {
    conversations, archivedChats, active, activeId, setActiveId, sendMessage, projectName, scopeProjectId,
    retryReply, stopStream,
    draft, setDraftText, setDraftAttachments,
    artifact, setArtifact, fullscreen, setFullscreen,
    leftOpen, setLeftOpen, rightOpen, setRightOpen,
    model, setModel, mode, setMode,
    isStreaming, rateReply,
    newChat, renameChat, deleteChat, duplicateChat, archiveChat, copyChatLink, toggleChatPin, continueChat,
  } = useWorkspaceState(projectId);
  const [renameId, setRenameId] = useState<string | null>(null);
  const [deleteId, setDeleteId] = useState<string | null>(null);

  // The sidebar advertises the shortcut, so it has to work everywhere in the screen.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "n") {
        e.preventDefault();
        newChat();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [newChat]);

  // Empty scope: a draft keeps header/thread/composer rendering, and the first
  // send materialises it into a persisted conversation via the store.
  const draftChat: Conversation = {
    id: "", title: "New chat", pinned: false, updatedAt: "", bucket: "today",
    model, projectId, project: projectName, messages: [],
  };
  const current = active ?? draftChat;
  const renameChatTarget = [...conversations, ...archivedChats].find((c) => c.id === renameId) ?? null;
  const deleteTarget = [...conversations, ...archivedChats].find((c) => c.id === deleteId) ?? null;

  const ConvListContent = (
    <ConversationSidebar
      conversations={conversations}
      archived={archivedChats}
      activeId={activeId}
      onSelect={setActiveId}
      onNew={newChat}
      onContinue={continueChat}
      onRename={setRenameId}
      onDelete={setDeleteId}
      onTogglePin={toggleChatPin}
      onDuplicate={duplicateChat}
      onArchive={archiveChat}
      onCopyLink={copyChatLink}
      emptyHint={projectId ? "No conversations in this project yet." : undefined}
    />
  );

  const ContextContent = (
    <ContextPanel
      projectId={scopeProjectId}
      projectName={projectName}
      model={model}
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
          conversation={current}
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
          conversation={current}
          mode={mode}
          draft={draft}
          onDraftText={setDraftText}
          onDraftAttachments={setDraftAttachments}
          onSend={sendMessage}
          onShare={() => copyChatLink(current.id)}
          onOpenArtifact={setArtifact}
          onFeedback={rateReply}
          streaming={isStreaming}
          onStop={stopStream}
          onRetry={retryReply}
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

      <ChatRenameDialog
        key={renameChatTarget?.id ?? "rename"}
        chat={renameChatTarget}
        open={!!renameChatTarget}
        onOpenChange={(v) => { if (!v) setRenameId(null); }}
        onSave={renameChat}
      />

      <AlertDialog open={!!deleteTarget} onOpenChange={(v) => { if (!v) setDeleteId(null); }}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete &quot;{deleteTarget?.title ?? "this chat"}&quot;?</AlertDialogTitle>
            <AlertDialogDescription>
              {deleteTarget && deleteTarget.messages.length > 0
                ? `This chat and its ${deleteTarget.messages.length} message${deleteTarget.messages.length === 1 ? " is" : "s are"} removed permanently from this browser.`
                : "This chat is removed permanently from this browser."}{" "}
              This cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              onClick={() => { if (deleteTarget) deleteChat(deleteTarget.id); }}
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
