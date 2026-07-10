## TASK 003.1 — Builder Functionalization Sprint

This is a very large scope. I'll execute it in phased batches, keeping the current visual language and only changing behavior/wiring. All state is mock + localStorage. No backend.

### Phase 1 — Foundation (mock data + persistence)
- Expand `src/lib/mock-data.ts` into a centralized store with `users, projects, chats, documents, builds, agents, notifications, activities, deployments, recommendations`.
- Add `src/lib/mock-store.ts`: typed `useStore` hook backed by localStorage (namespaced `arvo:*`), with reducers for CRUD (rename, duplicate, archive, delete, pin, toggle goal, mark read, connect/disconnect tool, etc.).
- Add `src/lib/settings-store.ts` for Settings persistence (general, appearance, AI, builder, notifications, keyboard, connections).
- Add `src/hooks/use-keyboard-shortcuts.ts` (global G+H/W/P, ⌘K, ⌘,, ⌘N, ⌘⇧P, Esc).

### Phase 2 — Global Shell polish
- `app-shell.tsx`: persist sidebar collapsed state (`arvo:sidebar`), mobile drawer, active-route highlight audit, route transitions (150–250ms fade), top bar wired (notifications drawer, profile menu, theme toggle, ⌘K).
- Profile menu: wire View profile → `/profile`, Preferences → `/settings`, Shortcuts modal, Theme submenu, Help toast, Logout (clears mock auth, keeps onboarding flag, redirects to `/login`).
- Notifications: convert to activity center with categories/filters, mark read / mark all read, empty state, deep-link.

### Phase 3 — Command Palette v2
- Rebuild `command-palette.tsx` as two-pane (list left, live detail right).
- Sections: Recent Projects, Recent Chats, Commands, Navigation, Settings.
- Full keyboard nav, fuzzy filter, recent history, action set: New Chat, New Project, Open Builder, Open Workspace, Open Settings, Toggle Theme, Deploy Build, Export PRD (all mock actions + toasts).

### Phase 4 — AI Workspace fixes/wiring
- Fix header/right-panel spacing, scroll containers, truncation.
- Left sidebar: search, pinned group, Today/Yesterday/Earlier, hover + context menu (rename, duplicate, delete, pin).
- Chat area: send, regenerate, copy, like/dislike, share, download, scroll-to-bottom FAB, auto-grow textarea, Shift+Enter newline.
- Right panel: reduce to Runtime, Goals, Documents, Activity, Memory (remove Skills). Every action functional (edit goals, doc preview modal, memory form).

### Phase 5 — Builder Workspace (main feature)
- Header actions: Pause / Resume (freeze agent tickers), Export modal, New Build modal, Orchestrate (kicks simulated orchestration).
- Build Overview KPIs bound to store; progress bar animates from stage completion.
- AI Build Intelligence cards driven by state; Suggested Next Action navigates to the relevant stage.
- Product Pipeline: click stage → opens stage workspace; completed/active/locked states; ←/→ nav; animated progress.
- Stage Workspace artifacts: each card wired to a modal (preview/edit/version history/copy/send/duplicate/regenerate/download).
- AI Recommendations: Accept / Dismiss / Save for later modify state.
- Build Memory: cards open detail drawers with searchable mock data.
- Connected Tools: connect/disconnect toggles, last-sync timestamps, health chip.
- Quick Actions: Regenerate / Snapshot / Share / Deploy with loading + success toasts.
- AI Router: prompt + model chips, "Route Task" runs simulated routing with explanation output.
- AI Orchestra: agent states cycle idle→thinking→working→completed on orchestrate.
- Activity Feed: filter, search, expand, auto-scroll.
- Build Health: animated metric bars, warnings expand to suggestions.

### Phase 6 — Projects, Home
- Projects: open (already), rename, duplicate, archive, delete, pin, search, status filter; fix badge/menu overlap and hover/empty states.
- Home: add Resume last build, Pending approvals, Recent deployments, Suggested next action — all navigating correctly.

### Phase 7 — Settings + Profile route
- Create `/settings` tabbed page (General, Appearance, AI, Builder, Notifications, Keyboard, Connections, About). Persist to localStorage.
- Create `/profile` route.
- Create `/notifications` full page (mirrors drawer).

### Phase 8 — Routing audit + interaction polish
- Ensure `/home /workspace /projects /projects/:id /builder /builder/:id /settings /notifications /profile /login` all resolve.
- Add `/builder/:id` route (mirrors builder with build param).
- Add global skeleton, focus rings, confirmation dialogs (delete/archive), toasts, transitions.

### Technical Notes
- No backend — everything runs off `mock-store` with localStorage rehydration.
- Keep current dark theme, Geist/Geist Mono, existing shadcn primitives.
- Prefer small targeted edits over full rewrites where possible; where the current file is already a large re-write (workspace, builder), edit in place with focused patches.
- Verification: run `tsgo` typecheck + Playwright smoke of `/home /workspace /builder /projects /settings /notifications` after each phase's major batch.

### Deliverable
A fully clickable Arvo demo where every button, menu, modal, shortcut, and route works from mock data — ready for alpha testing before backend integration.