# Workspace V1 + Home Handoff Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Deliver the approved Feature 003 Workspace V1 as a dependable, persistent conversational environment, and close the Home → Workspace `projectId` handoff gap the audit found.

**Architecture:** One authoritative conversation registry document (`arvo:conversations`) with write-first compare-and-swap persistence stays exactly as it is; the change moves behaviour into shared pure functions (ranking, search, title derivation, markdown blocks) that every consumer calls, adds a session-scoped draft buffer that is deliberately *not* a source of truth, and replaces the five direct `domains/projects` imports inside Workspace with the sanctioned `app/read-models/projects.read-model` seam (verified acyclic).

**Tech Stack:** React 19.2, TanStack Start/Router, Tailwind v4 + shadcn-style `shared/ui`, sonner, lucide-react, localStorage + sessionStorage. **No new dependency** — no markdown library, no syntax highlighter.

**Spec:** the approved Feature 003 specification is not in the repo; its contract is recorded in project memory at `C:\Users\X-CODEMON\.qoder\projects\C--Users-X-CODEMON-Desktop-X-arvo-os\memory\project-arvo-feature-003-approved.md`, and the feature-001/002 contracts it must respect are in `project-arvo-features-001-002-approved.md`. Both are requirements, not suggestions.

## Global Constraints

- Baseline: branch `lovable-dev`, HEAD `f1b053b`, working tree clean at plan time.
- Feature 003 **§20 boundary carries over**: implementation is authorised **only** for (1) Workspace V1 and (2) the Home → Workspace handoff. The **Workspace Tools Dock is DEFERRED** by the product owner after this plan was opened — no UI, no tools, no services, no infrastructure, no dependencies, no simulated Files/Terminal/Browser/Diff/Environment, and no change to existing systems to accommodate an assumed execution architecture. Feature 004 must not start.
- No real AI-provider execution may be introduced or implied. Canned replies are labelled `Demo replies · local canned text`, permanently and inline.
- `Regenerate` and `Continue` are removed (D6). Attachments, the attachment chips, the paperclip, the dropzone and the slash-command menu are removed (D2 + Correction 1). The model selector and the AI-mode selector are removed (D1).
- Existing protections must survive untouched: single registry document, CAS with adopt-and-retry, cross-tab adoption, the mid-stream guard, registry normalisation, seed pruning, hash deep links, late-callback protection, per-conversation draft isolation, write-verified feedback, and the *distinct* storage-full vs conflict messages.
- Project deletion never cascade-deletes conversations; orphans stay reachable and recoverable.
- Cross-feature ownership stays: Projects owns project identity/lifecycle, Workspace owns conversations, Forge (`domains/builder`) owns artifacts, Knowledge owns ingestion, Memory owns memory, Agents owns execution, Connections owns providers/models, Settings owns preferences.
- Project tab order remains Overview, Forge, Workspace, Tasks, Knowledge, Memory, Agents, Activity (Feature 002).
- D5: conversation events in Inbox are **deferred** to the Inbox/Notifications spec. This pass adds no Inbox event source for chats.
- Nothing in Workspace may present or invent a model identity: no selector, no badge, no row label, and no hardcoded `"Claude Sonnet 4"` fallback outside the Settings domain, which owns that preference (D1).
- Rail/thread/context widths from the spec: ~300 px conversation rail, ~820 px max thread width, ~340 px context rail.
- No unrelated refactoring, no fake success states, no deletion of working features to simplify.
- Tests must be RED first and may never be weakened to obtain green.

## Testing Strategy (established for this pass)

`package.json` has **no test runner** (`dev`, `build`, `preview`, `lint`, `format`). Two layers, both already repo-native:

1. **Pure unit tests** — `scratch-qa/unit-<area>.mjs` importing the `.ts` module directly. Verified on this machine: Node v24.19.0 strips types from `.ts` on plain `import`, so a pure module (type-only imports, no `@/` alias, no browser API) is testable with zero dependencies. This is where ranking, search, title derivation, seed pruning, bucket boundaries and the markdown block parser get proven.
2. **Live browser suites** — the existing `scratch-qa/suite-*.mjs` CDP harness (Chrome on `:9333` against dev server on `:8080`) for persistence, keyboard, responsive and cross-surface behaviour.

A module the unit layer must cover therefore keeps its logic browser-free: `utils/conversation-query.ts`, `utils/markdown.ts`, and any store transform extracted as a pure function.

## File Structure

**Create**
- `src/domains/workspace/utils/conversation-query.ts` — `deriveTitle`, `rankConversations`, `bucketOf`, `matchesConversation`, `searchConversations`. One matcher, one ranking, shared by rail / global search / palette. Pure.
- `src/domains/workspace/utils/markdown.ts` — block parser + inline tokenizer returning data, never HTML strings. Pure.
- `src/domains/workspace/hooks/useSessionDraft.ts` — sessionStorage draft buffer (replaces `useChatDrafts`).
- `src/domains/workspace/components/ConversationRowMenu.tsx` — keyboard-reachable per-row action control.
- `src/domains/workspace/components/ProjectScopeSelect.tsx` — reassignment selector (global scope) + read-only scope label (project scope).
- `src/app/read-models/projects.read-model.ts` additions + `scratch-qa/unit-conversation-query.mjs`, `scratch-qa/unit-markdown.mjs`, `scratch-qa/unit-seed-prune.mjs`, `scratch-qa/suite-s-workspace-v1.mjs`.

**Modify** — `state/conversation-store.ts`, `types/workspace.types.ts`, `data/workspace.mock.ts`, `utils/workspace.utils.ts`, `hooks/useConversations.ts`, `hooks/useWorkspaceState.ts`, `hooks/useWorkspaceActions.ts`, `components/{WorkspaceScreen,ConversationSidebar,ConversationRow,ChatComposer,ChatThread,ChatMessage,ContextPanel,ArtifactPanel,StructuredResponse,EmptyChat,WorkspaceHeader}.tsx`, `index.ts`, `src/routes/_app.workspace.tsx`, `src/app/read-models/{workspace.read-model.ts,projects.read-model.ts,index.ts}`, `src/app/layouts/components/{GlobalSearch.tsx,ShellContextMenu.tsx}`, `src/app/command-palette/hooks/useCommandPalette.ts`, `src/domains/projects/components/ProjectShell.tsx`, `src/domains/home/hooks/useHomeState.ts`, `src/domains/home/components/HomeComposer.tsx`, `src/infrastructure/persistence/storage-keys.ts`, `docs/architecture.md`.

**Delete** — `components/ModelSelector.tsx`, `components/AIModeSelector.tsx`, `hooks/useChatDrafts.ts`.

---

### Task 1: Shared search, ranking and title derivation

**Files:** Create `src/domains/workspace/utils/conversation-query.ts`; Modify `src/domains/workspace/utils/workspace.utils.ts:8-22`, `src/domains/workspace/components/ConversationSidebar.tsx:83-96`, `src/app/read-models/workspace.read-model.ts:31-37`, `src/app/layouts/components/GlobalSearch.tsx:16-34`, `src/app/command-palette/data/palette-actions.tsx:107-111`; Test `scratch-qa/unit-conversation-query.mjs`

**Interfaces:**
- Consumes: `Conversation` (`{id,title,pinned,updatedAt,bucket?,archived?,messages[]}`), `Message` (`{id,role,content}`).
- Produces:
  - `deriveTitle(text: string): string` — trimmed, inner-whitespace collapsed, ≤48 chars with `…`.
  - `rankConversations(list: Conversation[]): Conversation[]` — pinned first, then `updatedAt` descending, stable.
  - `bucketOf(iso: string): ConvBucket` — calendar-aware Today / Yesterday / This Week / Older, computed **at read time from `updatedAt`**. The persisted `bucket` field is never used for grouping: a stored value goes stale the moment the day rolls over, so it stays only as a tolerated legacy field (Task 3 stops writing it).
  - `matchesConversation(c: Conversation, term: string): boolean` — title **or any message body**.
  - `searchConversations(list: Conversation[], term: string): { conversation: Conversation; snippet?: string }[]`.

- [x] **Step 1: Write the failing unit test** — `scratch-qa/unit-conversation-query.mjs` importing `../src/domains/workspace/utils/conversation-query.ts`, asserting: a 120-char prompt truncates to 48 ending in `…`; `"  spaced   out  "` collapses to `"spaced out"`; empty → `"New conversation"`; pinned ranks above a newer unpinned; two unpinned sort `updatedAt` desc; a term found only in `messages[1].content` matches while a non-matching term does not; archived is excluded by the caller not by the matcher.
- [x] **Step 2: Run it, confirm RED** — `node scratch-qa/unit-conversation-query.mjs` → module not found / assertion failure.
- [x] **Step 3: Implement** the module (pure, type-only imports, no `@/` alias so Node can strip it).
- [x] **Step 4: Run it, confirm GREEN.**
- [x] **Step 5: Replace the four consumer call sites** with the shared functions; delete the now-duplicated truncation expression in `useConversations.sendMessage` and the title-only filter in the sidebar.
- [x] **Step 6: `npx tsc --noEmit`** clean.
- [ ] **Step 7: Commit** `git commit -m "feat(workspace): one shared conversation search, ranking and title derivation"`.

**Criteria:** search covers titles and message bodies; behaviour identical across rail, global search and palette; pinned first; `updatedAt` desc within buckets; derived titles correct; manual rename authoritative.

---

### Task 2: Markdown subset renderer

**Files:** Create `src/domains/workspace/utils/markdown.ts`; Modify `src/domains/workspace/components/StructuredResponse.tsx`, `src/domains/workspace/utils/workspace.utils.ts` (drop `parseBlocks`/`inline`); Test `scratch-qa/unit-markdown.mjs`

**Interfaces:**
- Produces `parseMarkdown(text: string): Block[]` where
  `Block = { kind: "paragraph"; text: string } | { kind: "heading"; level: 1|2|3; text: string } | { kind: "list"; ordered: boolean; items: string[] } | { kind: "code"; language?: string; text: string }`
  and `tokens(line: string): Token[]` with `Token = { kind: "text"|"bold"|"code"|"link"; text: string; href?: string }`.
- Consumed by `StructuredResponse`, which maps tokens to React elements — **no `dangerouslySetInnerHTML` anywhere**.

- [x] **Step 1: RED** — assert consecutive non-blank lines group into one paragraph, a blank line splits, `**bold**`/`` `code` ``/`https://x.y` produce the right tokens, a fenced block records its info string as `language` and its exact inner text, an unclosed fence still renders as code, and `<img src=x onerror=alert(1)>` survives as inert **text** (the XSS guard the audit could not fuzz).
- [x] **Step 2: Implement** parser + tokeniser; rewrite `StructuredResponse` to render them, giving a fenced block a header row with the language label and a copy-code button.
- [x] **Step 3: GREEN**, then `npx tsc --noEmit`.
- [ ] **Step 4: Commit** `feat(workspace): markdown subset rendering with code language labels and copy`.

**Criteria:** paragraphs, headings, bold, lists, inline code, fenced code with language + copy; long replies readable; no highlighter; no innerHTML.

---

### Task 3: Store seam, ISO seeds, retired-seed prune, reassign and paired delete

**Files:** Modify `src/domains/workspace/state/conversation-store.ts:3,60-83,254-273,275-318`, `src/domains/workspace/data/workspace.mock.ts:10-30`, `src/domains/workspace/hooks/{useConversations.ts:9,useWorkspaceActions.ts:6,useWorkspaceState.ts:5}`, `src/domains/workspace/components/ConversationSidebar.tsx:9`, `src/app/read-models/projects.read-model.ts`, `src/app/read-models/index.ts`; Test `scratch-qa/unit-seed-prune.mjs`

> Verified correction to the audit note: the direct `@/domains/projects` import count inside Workspace is **five** files, not three — `conversation-store.ts:3`, `useConversations.ts:9`, `useWorkspaceActions.ts:6`, `useWorkspaceState.ts:5`, `ConversationSidebar.tsx:9`. All five route through `@/app/read-models` in this task (the read-model already exports `getProjectDirectory` and `findProject`, so only the two store-side accessors below are new).

**Interfaces:**
- Consumes (new seam, replacing `@/domains/projects`): `projectIdForName(name: string): string | undefined` and `retiredProjectSeeds(): { projectIds: string[]; projectNames: string[] }` from `@/app/read-models/projects.read-model` — verified acyclic (that module never imports workspace).
- Produces: `reassignConversation(id: string, projectId: string | undefined, project?: string): boolean`, `removeMessagePair(id: string, userMessageId: string): boolean`, `LEGACY_SEED_CHAT_IDS` prune inside `ensureLoaded`.

- [x] **Step 1: RED** — extract the prune predicate as a pure `pruneSeedChats(list, retiredIds, retiredNames)` and unit-test: the eight legacy ids are removed, a live user chat sharing no id survives, a chat whose project name matches a retired name but whose `projectId` resolves to a live project survives, and the function is idempotent.
- [x] **Step 2: Replace all five direct domain imports** — the store with the two new read-model accessors, and `useConversations` / `useWorkspaceActions` / `useWorkspaceState` / `ConversationSidebar` with the read-model's existing `findProject` / `getProjectDirectory` / `useProjectSummaries`; `grep -n '@/domains/projects' src/domains/workspace` must then return nothing. Run `npx tsc --noEmit`.
- [x] **Step 3: Rewrite `workspace.mock.ts`** to exactly two complete conversations with real ISO timestamps computed at module load — one `projectId: "p1"` / `project: "Arvo Platform"`, one with neither — each carrying a user message and a finished assistant message (the second owns the sample artifact so the reader stays reachable).
- [x] **Step 4: Stop writing the stale-prone `bucket`** — drop `bucketForUpdate` from the store's three `touch` call sites (`beginReply`, `beginExchange`, `completeReply`, `cancelReply`) and delete the helper; `normalize` keeps accepting a legacy `bucket` so stored documents still parse. Grouping is Task 1's read-time `bucketOf`.
- [x] **Step 5: Add `reassignConversation`** through the existing `touch(...)` write-first path, patching `projectId`, the denormalised `project` name and `updatedAt`; returns false on refusal.
- [x] **Step 6: Add `removeMessagePair`** deleting a user message and, only when it is the immediately following assistant record, that reply too.
- [x] **Step 7: GREEN**, `npx tsc --noEmit`, live check that an existing browser document containing the old `c1..c8` seeds converges to the two new ones while a user-created chat is untouched.
- [ ] **Step 8: Commit** `feat(workspace): ISO seed conversations, retired seed pruning, reassign and paired delete`.

**Criteria:** seed timestamps are real ISO; samples removable; no cascade delete; orphan recovery; CAS/cross-tab/late-callback protections intact (verified by the existing suite R still passing).

---

### Task 4: Session-scoped draft persistence

**Files:** Create `src/domains/workspace/hooks/useSessionDraft.ts`; Delete `src/domains/workspace/hooks/useChatDrafts.ts`; Modify `src/infrastructure/persistence/storage-keys.ts` (add `workspace.drafts: key("workspace","drafts")`), `src/domains/workspace/hooks/useWorkspaceState.ts:14,33`

- [x] **Step 1: RED** in `scratch-qa/suite-s-workspace-v1.mjs`: type in chat A, switch to chat B, A's text is still there; reload the tab in the same session, it is still there; a second tab does not see it after the first closes.
- [x] **Step 2: Implement** — one sessionStorage JSON map keyed by conversation id (`""` for the virtual draft), read on mount, written on change (guarded try/catch: a blocked sessionStorage must degrade to in-memory and say nothing false), never read by the registry.
- [x] **Step 3: Clear on successful send only** — a failed `beginExchange` keeps the text.
- [ ] **Step 4: GREEN** + `npx tsc --noEmit`; commit `feat(workspace): session-scoped composer drafts per conversation`.

---

### Task 5: Virtual draft — no empty record on New Chat

**Files:** Modify `src/domains/workspace/hooks/useConversations.ts:144-172`, `hooks/useWorkspaceActions.ts:21-34,103-106`, `components/WorkspaceScreen.tsx:36-53`, `src/app/command-palette/hooks/useCommandPalette.ts:55-57`, `src/app/layouts/components/ShellContextMenu.tsx:36-47`

- [ ] **Step 1: RED** — clicking New Chat leaves the registry document length unchanged; typing + sending creates exactly one conversation whose title is derived from the message; a storage-refused create reports failure and leaves no record.
- [ ] **Step 2: Make `newChat()` local** (clear the draft, select the virtual chat, no store write). Cross-surface entries (palette, shell context menu) reach the same state through the URL, not a new action abstraction: navigate to the Workspace route for the current scope with the reserved fragment `#new`, which `useConversations` treats as "virtual draft" rather than a chat id (it is already filtered against the in-scope id set, so `new` simply never matches — the selection effect must map that reserved token to the draft instead of ignoring it).
- [ ] **Step 3: Move creation into `sendMessage`** — when there is no active chat, derive the title with `deriveTitle`, create with `{ title, projectId, project }`, and only then `beginExchange`; on any refusal show the distinct storage-failure copy and keep the text.
- [ ] **Step 4: Guard derivation** so a chat the user renamed (a `titleLocked`-free check is not needed: derivation runs only at creation) is never re-derived later.
- [ ] **Step 5: Remove `continueChat`** and the `Ctrl/⌘+N` toast-only path; commit.

---

### Task 6: Conversation rail — ordering, search, empty states, keyboard rows

**Files:** Modify `components/ConversationSidebar.tsx`, `components/ConversationRow.tsx`; Create `components/ConversationRowMenu.tsx`

- [ ] **Step 1: RED** — a row is reachable and operable with Tab + Enter; every action (rename, pin, duplicate, archive, unarchive, delete) opens from a focusable control with no pointer; the three empty states are textually distinct; the Archived header counts the filtered set.
- [ ] **Step 2: Render the row as a real `<button>`** (drop `cursor-pointer` div), keep the visual, add `aria-current` for the active chat, and put the action menu in a `DropdownMenu` triggered by a visible kebab that appears on hover **and** on focus-within.
- [ ] **Step 3: Drive the rail from `rankConversations` + `searchConversations`** with `bucketOf`, labels `Today / Yesterday / This Week / Older`, and the archived list always reachable.
- [ ] **Step 4: Three empty states** — none / no results / archived empty — each with the action that resolves it.
- [ ] **Step 5: GREEN**, `npx tsc --noEmit`, commit.

---

### Task 7: Composer — attachments and slash menu removed, scope selector

**Files:** Modify `components/ChatComposer.tsx` (whole file), `components/ChatThread.tsx:16-31,72-81`, `components/EmptyChat.tsx`, `types/workspace.types.ts` (drop `attachments`, `AiMode`, `AiModeConfig`, `SlashCommand`), Create `components/ProjectScopeSelect.tsx`

- [ ] **Step 1: RED** — no `[title="Attach file"]`, no `input[type=file]`, no dropzone handler, no slash menu in the DOM; a `.md`-named message renders no chip; suggestions only prefill.
- [ ] **Step 2: Rewrite the composer** — textarea, Enter/Shift+Enter, disabled-when-empty send, Stop while pending, auto-grow, a permanent demo label, and the scope selector where the current context allows it.
- [ ] **Step 3: Project scope selector** — in Global Workspace it lists real projects and calls `reassignConversation` for a persisted chat (and sets the pending scope for a draft); in Project Workspace it renders the fixed scope with no path to clear it.
- [ ] **Step 4: Prompts become examples** — `EmptyChat` gets a "Examples — inserts text, sends nothing" label and drops the mode grid.
- [ ] **Step 5: GREEN** + commit.

---

### Task 8: Message rendering and actions

**Files:** Modify `components/ChatMessage.tsx`, `components/ChatThread.tsx:43-68`, `WorkspaceScreen.tsx` (delete dialog wiring), `utils/message-io.ts`

- [ ] **Step 1: RED** — assistant row exposes Copy / Like / Dislike / "Export this message as Markdown" / "Open link to this chat" and **no** Regenerate; user row exposes Copy and Delete; deleting a user message removes its paired reply after confirmation and cancels nothing when dismissed; like→dislike→none round-trips and only toasts after the store confirms.
- [ ] **Step 2: Implement** the action set, the paired-delete confirmation dialog, and the inline demo marker on each assistant bubble; keep the interrupted banner and Retry exactly as they are.
- [ ] **Step 3: Remove** the attachment chip block from the user bubble and the `Share` mislabelling.
- [ ] **Step 4: GREEN** + commit.

---

### Task 9: Context rail sections

**Files:** Modify `components/ContextPanel.tsx:84-263`

- [ ] **Step 1: RED** — the rail renders Project Context, Runtime, Knowledge, Memory, Activity and no "Suggested next", no Agents section, no mode label.
- [ ] **Step 2: Implement** — Runtime becomes a factual label row (`Demo replies · local canned text`, plus the honest `Not measured` pairs); global scope explains the missing project and renders the selector; keep every value from the read models with honest empty states.
- [ ] **Step 3: GREEN** + commit.

---

### Task 10: Layout, artifact overlay, rail persistence

**Files:** Modify `components/WorkspaceScreen.tsx:85-148`, `components/WorkspaceHeader.tsx`, `components/ArtifactPanel.tsx:52-56`, `src/domains/projects/components/ProjectShell.tsx:131-135,176`

- [ ] **Step 1: RED** at 1440 / 768 / 390 — no nested scrollbar from a viewport-height calculation; opening an artifact at 390px shows a readable, closable reader; the artifact never depends on the context rail; rail visibility survives a reload in the same tab.
- [ ] **Step 2: Replace** `h-[calc(100vh-3rem)]` with `h-full min-h-0 flex` and include `workspace` in `ProjectShell`'s fit exemption alongside `tasks`.
- [ ] **Step 3: Artifact reader as one overlay** at every width (right-anchored sheet on desktop, full-screen below it); drop the inert `prose …` classes and render the body through the Task-2 renderer.
- [ ] **Step 4: Persist both rail toggles** in sessionStorage; commit.

---

### Task 11: Remove fake provider controls and fix route metadata

**Files:** Delete `components/ModelSelector.tsx`, `components/AIModeSelector.tsx`; Modify `data/workspace.mock.ts` (drop `MODELS`, `AI_MODES`, `SLASH_COMMANDS`, `EMPTY_CHAT_PROMPTS`), `hooks/useWorkspaceState.ts:9-10,25-38`, `hooks/useConversations.ts:62`, `components/WorkspaceHeader.tsx`, `src/routes/_app.workspace.tsx:5-12`, `src/domains/workspace/index.ts`

- [ ] **Step 1: RED** — the DOM contains no fake model name and no mode selector anywhere in Workspace; `document.querySelector('meta[name=description]').content` no longer says "Chat with your AI team".
- [ ] **Step 2: Implement** — the per-chat stored `model` field stays in the type and untouched in data, written only from `storageKeys.settings.defaultModel` and never presented as a selectable control; replace the header pickers with the demo badge; rewrite the route `head()` to describe what the screen does.
- [ ] **Step 3: GREEN** + commit.

---

### Task 12: Home → Workspace `projectId` handoff

**Files:** Modify `src/domains/home/hooks/useHomeState.ts:108-132,145-152`, `src/domains/home/components/HomeComposer.tsx`, `src/domains/home/types/home.types.ts`

- [ ] **Step 1: RED** — selecting a project on Home then submitting creates a conversation whose `projectId` equals that project, opens `/projects/<id>/workspace` (or `/workspace` when unassigned) with the correct scope visible **before** the first assistant token, and a Home-submitted conversation never carries an `attachments` record.
- [ ] **Step 2: Pass the scope** — resolve the selected project from the Home project chip (the control Feature 001 approved), include `projectId` + denormalised `project` in `createConversation`, and navigate to the project-scoped Workspace when a project is selected.
- [ ] **Step 3: Reuse `deriveTitle`** instead of the duplicated inline truncation; keep the honest failure toast.
- [ ] **Step 4: Stop fabricating attachments** — remove the dropzone/file-name staging that writes `{name, size: "", type: "file"}` records Workspace can no longer render; this is a correctness consequence of D2, not a Home redesign.
- [ ] **Step 5: Isolation assertion** — a Home chat created for project A shows nothing from project B in thread, selector or context rail; GREEN + commit.

---

### Task 13: Cross-surface sync and architecture record

**Files:** Modify `src/app/read-models/workspace.read-model.ts`, `src/app/read-models/index.ts`, `docs/architecture.md`

- [ ] **Step 1: Expose** ranked/searched conversation views so Home, Inbox and the palette consume the same ordering as the rail.
- [ ] **Step 2: Update** `docs/architecture.md` — the conversation registry no longer imports the projects domain directly (the documented cycle justification is retired by the `projects.read-model` accessor), and record the Workspace Tools Dock constraint: no project carries a working directory or repository binding, so a Files/Terminal/Diff surface needs a substrate this build does not have.
- [ ] **Step 3: `npm run lint`, `npx tsc --noEmit`, `npm run build`.**
- [ ] **Step 4: Commit.**

---

### Task 14: Full regression, browser verification, report

- [ ] Run the whole `scratch-qa` batch (suites A–R plus the new unit files and suite S) against a live dev server; every previously-green assertion must still pass.
- [ ] Browser-verify the §17 workflows end to end on desktop 1440, tablet 768 and mobile 390, with keyboard-only passes over the rail, composer and message actions.
- [ ] Report: implemented, files changed and why, persistence/schema notes, test and build results, known limitations (Tools Dock deferred with its evidence), and what remains for approval.
- [ ] Update project memory with implementation status and evidence; leave the approved specs unchanged.
