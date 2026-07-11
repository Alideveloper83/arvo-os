# TASK 003.2 — Polish Sprint Plan

Scope: polish existing UX (Home, Workspace, Projects, Builder, Notifications, Profile, Settings, Command Palette). No new modules, no redesigns. All state via mock + `usePersistedState`.

## Phase 1 — Command Palette V2 (highest priority)
Rewrite `src/components/command-palette.tsx` as a two-pane Raycast/Linear-style launcher.

- **Left pane** (sections, scrollable): Quick Actions, Navigation, Recent Projects, Recent Chats, Settings, plus fuzzy-matched results when typing.
- **Right pane** (preview): shows details for the highlighted item — icon, title, description, keyboard shortcut hint, contextual metadata (project stage, chat time, action target).
- Keyboard: `⌘/Ctrl+K` open, `Esc` close, `↑/↓` navigate cross-section, `→/←` optional focus swap, `Enter` execute, `⌘/Ctrl+Backspace` clear query.
- Fuzzy match (small in-house scorer, no dep). Persist recent items to `arvo:cmd-recents` (already exists) + `arvo:cmd-history` for last-used commands.
- Actions wired to mock behaviors + toasts: New Chat, New Project, Open Builder/Workspace/Settings, Toggle Theme, Deploy Build, Export PRD, Sign Out.
- Smooth mount/exit transition (existing `CommandDialog` handles this; add subtle framer-less CSS fade on inner panes).
- Empty state: illustration block, hint text, suggested actions.

## Phase 2 — AI Workspace polish (`src/routes/_app.workspace.tsx`)
- **Left sidebar**: sticky search, uniform section spacing (`space-y-1.5`), improved active/hover states, better truncation via `min-w-0 + truncate`. Right-click context menu ONLY on conversation rows: Continue, Rename, Duplicate, Pin/Unpin, Move to Project (submenu of mock projects), Archive, Delete. Wire to local state + toasts.
- **Center chat**: tighten message spacing, better code block (`bg-muted rounded-md border`), auto-grow textarea (already there — verify), Shift+Enter newline, drag-drop upload zone (visual only + toast), per-message Copy/Regenerate/Continue buttons on hover, refined loading state.
- **Right panel**: remove any Skills residue, keep Project Overview, Build Readiness, Resources, Timeline, Memory, Active Agents, Suggested Next Action. Fix header spacing, add `scrollbar-gutter: stable`, collapse to sheet under `lg`.

## Phase 3 — Projects (`src/routes/_app.projects.tsx` + `project-card.tsx`)
- Fix badge overlap (absolute → flex row), tighten card spacing, refine hover.
- Right-click context menu on project cards: Open, Open Builder, Open Workspace, Rename (inline dialog), Change Icon (emoji picker mock), Duplicate, Pin/Unpin, Archive, Delete. Persist changes with `usePersistedState('arvo:projects', …)`.
- Polished empty state with primary "New project" CTA.

## Phase 4 — Builder responsive + context menus (`src/routes/_app.builder.tsx`)
- Fix responsive: pipeline stages horizontal scroll on mobile, agent grid → `grid-cols-1 sm:grid-cols-2 lg:grid-cols-4`, KPI row → `grid-cols-2 lg:grid-cols-4`, timeline `max-h-80 overflow-y-auto` (already), modals become full-screen sheets on `<sm`.
- Context menu on artifact rows: Open, Edit, Copy, Duplicate, Export, Send to Lovable/v0/Cursor, Version History, Delete.
- Context menu on activity items: View Details, Open Related Artifact, Copy Log, Retry Task.
- No context menus on KPI cards or metric widgets.

## Phase 5 — Notifications (`src/routes/_app.notifications.tsx`)
- Tighten header/close spacing, responsive filter row (horizontal scroll on mobile with soft edges), refined empty state with "Go to Home" CTA, better deep-link mapping (already partial).

## Phase 6 — Profile (`src/routes/_app.profile.tsx`)
- Avatar upload preview (FileReader → data URL, stored in `usePersistedState`), stats grid `grid-cols-2 sm:grid-cols-4`, pinned projects `grid-cols-1 sm:grid-cols-2`, mobile stacking.
- Logout preserves onboarding (already handled by `auth.clear`).

## Phase 7 — Settings (`src/routes/_app.settings.tsx`)
- Tabs: General, Appearance, AI, Builder, Notifications, Keyboard, Connections, About.
- Every field wired to `usePersistedState('arvo:settings:*', …)`.
- Appearance uses existing `theme-provider`.
- Connections list (GitHub / Vercel / Supabase / Figma) with mock connect/disconnect toggles.
- About: version string, changelog modal, licenses modal.

## Phase 8 — Mobile & tablet responsiveness (cross-cutting)
- App shell: sidebar becomes drawer under `md` (already partial — verify), 44px touch targets, no horizontal scroll except code.
- Workspace: mobile stack → chat list drawer, chat screen, context sheet triggered by top-right button.
- Builder: vertical stack under `lg`, tables `overflow-x-auto`.
- Modals convert to bottom sheets under `sm` via a `ResponsiveDialog` helper wrapping shadcn Dialog + Sheet.

## Phase 9 — Accessibility & audit
- Focus rings on all interactives (`focus-visible:ring-2 ring-ring/60`).
- ARIA labels on all icon-only buttons.
- Verify all routes resolve, remove any dead links, ensure `/builder/:id` alias works, notification/profile/settings links work.
- Polished empty states for: No projects, No chats, No notifications, No documents, No activity, No search results.

## Phase 10 — Design system pass
- Sweep for hardcoded colors, standardize border radius (`rounded-lg` cards / `rounded-md` controls), unify shadow tokens, unify skeleton loader style, unify toast usage via `sonner`.

## Technical notes
- No new deps except possibly `cmdk`-native fuzzy (already inside shadcn `Command`). Fuzzy scoring inline (~20 LOC).
- All persistence via existing `usePersistedState`. Keys namespaced `arvo:*`.
- Keep dark theme + Geist typography untouched.
- Prefer targeted `line_replace` over full rewrites.

## Deliverables checklist
- [ ] Command palette V2 with two-pane layout
- [ ] Workspace polish + conversation context menu
- [ ] Projects context menu + card fixes
- [ ] Builder responsive + artifact/activity context menus
- [ ] Notifications + Profile + Settings polish
- [ ] Full responsive pass (desktop / tablet / mobile)
- [ ] a11y + routing audit
- [ ] Empty states everywhere
- [ ] Design system consistency sweep

Given the size (~10 files, ~1500 LOC of edits), I'll ship in the order above so each phase is independently reviewable.
