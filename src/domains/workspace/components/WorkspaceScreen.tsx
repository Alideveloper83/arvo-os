import { useEffect, useState } from "react";
import { useWorkspaceState } from "../hooks/useWorkspaceState";
import { ConversationSidebar } from "./ConversationSidebar";
import { WorkspaceHeader } from "./WorkspaceHeader";
import { ChatThread } from "./ChatThread";
import { ChatRenameDialog } from "./ChatRenameDialog";
import { DeleteMessageDialog } from "./DeleteMessageDialog";
import { ArtifactPanel } from "./ArtifactPanel";
import { ContextPanel } from "./ContextPanel";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/shared/ui/alert-dialog";
import type { Conversation } from "../types/workspace.types";

/**
 * One screen, two contexts: mounted without `projectId` it is the global
 * Workspace — the whole library, split into Normal Chats and a heading per
 * project that has chats; mounted with one it is that project's Workspace, whose
 * rail lists only that project's chats and whose new chats carry the id. Both
 * read the same authoritative conversation store, filtered in the read model
 * rather than dressed up by a label.
 */
export function WorkspaceScreen({ projectId }: { projectId?: string }) {
  const {
    conversations,
    archivedChats,
    active,
    activeChatId,
    setActiveId,
    sendMessage,
    projectName,
    scopeProjectId,
    retryReply,
    stopStream,
    draft,
    setDraftText,
    composerProjectId,
    setDraftProjectId,
    setChatScope,
    artifact,
    setArtifact,
    fullscreen,
    setFullscreen,
    leftOpen,
    setLeftOpen,
    rightOpen,
    setRightOpen,
    isStreaming,
    rateReply,
    newChat,
    renameChat,
    deleteChat,
    duplicateChat,
    archiveChat,
    copyChatLink,
    toggleChatPin,
    deleteMessage,
  } = useWorkspaceState(projectId);
  const [renameId, setRenameId] = useState<string | null>(null);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  // The message whose delete is being confirmed, with its text so the dialog can
  // name what is about to be lost.
  const [deleteMsg, setDeleteMsg] = useState<{
    conversationId: string;
    messageId: string;
    text: string;
  } | null>(null);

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

  // The reader is a plain overlay, not a dialog, so Escape has to be wired here.
  useEffect(() => {
    if (!artifact) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      e.preventDefault();
      setArtifact(null);
      setFullscreen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [artifact, setArtifact]);

  // The draft (empty scope, or New chat / `#new`) keeps header, thread and composer
  // rendering; the first send that lands is what creates the persisted conversation.
  const draftChat: Conversation = {
    id: "",
    title: "New chat",
    pinned: false,
    updatedAt: "",
    bucket: "today",
    projectId: composerProjectId,
    project: projectName,
    messages: [],
  };
  const current = active ?? draftChat;
  const renameChatTarget =
    [...conversations, ...archivedChats].find((c) => c.id === renameId) ?? null;
  const deleteTarget = [...conversations, ...archivedChats].find((c) => c.id === deleteId) ?? null;

  /**
   * One control, two meanings, both real writes: a persisted chat moves through
   * the registry, a draft records the scope its first send will be stored under.
   */
  const selectScope = (id: string | undefined) => {
    if (active) setChatScope(active.id, id);
    else setDraftProjectId(id);
  };

  /** The thread asks; the dialog decides. Nothing is removed until a confirm lands. */
  const askDeleteMessage = (conversationId: string, messageId: string, text: string) =>
    setDeleteMsg({ conversationId, messageId, text });

  const ConvListContent = (
    <ConversationSidebar
      conversations={conversations}
      archived={archivedChats}
      // The rail marks the chat actually on screen, not the raw selection pointer:
      // with no fragment yet the thread falls back to the first chat, and that row
      // is the current one.
      activeId={activeChatId}
      onSelect={setActiveId}
      onNew={newChat}
      onRename={setRenameId}
      onDelete={setDeleteId}
      onTogglePin={toggleChatPin}
      onDuplicate={duplicateChat}
      onArchive={archiveChat}
      onCopyLink={copyChatLink}
      emptyHint={projectId ? "No conversations in this project yet." : undefined}
      groupedByProject={!projectId}
    />
  );

  const ContextContent = (
    <ContextPanel
      projectId={scopeProjectId}
      projectName={projectName}
      fixedScope={!!projectId}
      onSelectScope={selectScope}
    />
  );

  return (
    <div
      data-slot="workspace-root"
      className="relative flex h-full min-h-0 overflow-hidden bg-background"
    >
      {leftOpen && (
        <div className="hidden md:flex w-[300px] shrink-0 border-r border-border bg-sidebar/40">
          {ConvListContent}
        </div>
      )}

      <div className="flex-1 min-w-0 flex flex-col">
        <WorkspaceHeader
          conversation={current}
          leftOpen={leftOpen}
          rightOpen={rightOpen && !artifact}
          onToggleLeft={() => setLeftOpen((v) => !v)}
          onToggleRight={() => setRightOpen((v) => !v)}
          mobileLeft={ConvListContent}
          mobileRight={ContextContent}
        />
        <ChatThread
          conversation={current}
          draft={draft}
          onDraftText={setDraftText}
          onSend={sendMessage}
          onShare={() => copyChatLink(current.id)}
          onOpenArtifact={setArtifact}
          onFeedback={rateReply}
          onDeleteMessage={askDeleteMessage}
          streaming={isStreaming}
          onStop={stopStream}
          onRetry={retryReply}
          scopeProjectId={composerProjectId}
          fixedScope={!!projectId}
          onScopeSelect={selectScope}
        />
      </div>

      {/* One reader at every width: right-anchored when the screen has room for a
          column, full-screen below that. It overlays the whole workspace, so the
          artifact never depends on what the context rail is doing. */}
      {artifact && (
        <div
          className="absolute inset-0 z-30 flex justify-end bg-background/70 backdrop-blur-[2px]"
          onClick={(e) => {
            if (e.target === e.currentTarget) {
              setArtifact(null);
              setFullscreen(false);
            }
          }}
        >
          <div
            className={`flex h-full w-full flex-col border-l border-border bg-card shadow-xl ${
              fullscreen ? "" : "lg:w-[620px]"
            }`}
          >
            <ArtifactPanel
              artifact={artifact}
              onClose={() => {
                setArtifact(null);
                setFullscreen(false);
              }}
              fullscreen={fullscreen}
              onToggleFullscreen={() => setFullscreen((v) => !v)}
            />
          </div>
        </div>
      )}

      {rightOpen && (
        <div className="hidden lg:flex w-[340px] shrink-0 border-l border-border bg-sidebar/30">
          {ContextContent}
        </div>
      )}

      <ChatRenameDialog
        key={renameChatTarget?.id ?? "rename"}
        chat={renameChatTarget}
        open={!!renameChatTarget}
        onOpenChange={(v) => {
          if (!v) setRenameId(null);
        }}
        onSave={renameChat}
      />

      <AlertDialog
        open={!!deleteTarget}
        onOpenChange={(v) => {
          if (!v) setDeleteId(null);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              Delete &quot;{deleteTarget?.title ?? "this chat"}&quot;?
            </AlertDialogTitle>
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
              onClick={() => {
                if (deleteTarget) deleteChat(deleteTarget.id);
              }}
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <DeleteMessageDialog
        open={!!deleteMsg}
        messages={current.messages}
        messageId={deleteMsg?.messageId ?? ""}
        text={deleteMsg?.text ?? ""}
        onCancel={() => setDeleteMsg(null)}
        onConfirm={() => {
          if (deleteMsg) deleteMessage(deleteMsg.conversationId, deleteMsg.messageId);
        }}
      />
    </div>
  );
}
