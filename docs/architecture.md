# Arvo — Codebase Architecture

Arvo is organised in four layers. Dependencies always point downward:
`routes → app → domains → shared / infrastructure`.

```text
src/
  routes/          thin TanStack route files (head() meta + screen component)
  app/             application shell: layouts, navigation, chrome
  domains/         feature domains (home, projects, workspace, builder, notifications)
  shared/          UI primitives, hooks, utils, command palette
  infrastructure/  auth, persistence (localStorage), cross-cutting services
  lib/             server functions, MCP server, error reporting
```

## Route layer

Route files under `src/routes/` are wrappers only: they declare
`createFileRoute`, per-route `head()` metadata, and render a domain screen.
No layout, data or business logic lives here.

```tsx
// src/routes/_app.home.tsx
export const Route = createFileRoute("/_app/home")({ head: () => ({ meta: [...] }), component: HomeScreen });
```

`_app.tsx` is the authenticated shell layout (`AppShell` + `<Outlet />`).

## Domain layer

Each domain follows the same internal shape:

```text
src/domains/<domain>/
  components/   presentational + screen components (<Domain>Screen is the route entry)
  hooks/        state machines and actions (use<Domain>State, use<Domain>Actions)
  data/         mock data and static UI maps (icons, tone classes, labels)
  types/        domain models
  utils/        pure helpers
  index.ts      public barrel — the only import surface for other layers
```

Cross-domain imports go through the barrel (`@/domains/projects`), never deep
paths. Example: `home` consumes `ProjectSnapshotCard` and `initialProjects`
from the projects barrel.

## Shared layer

- `shared/ui/*` — shadcn/Radix primitives (never import from domains).
- `shared/hooks/*` — `use-mobile`, `use-persisted-state`.
- `shared/components/*` — `PageHeader`, `theme-provider`, logo.
- `shared/command-palette/*` — global launcher (search, preview, actions).
- `shared/utils/cn.ts` — the single `cn()` helper.

## Infrastructure layer

- `infrastructure/auth` — mock auth service, types, storage.
- `infrastructure/persistence` — SSR-safe localStorage wrapper and the
  `arvo:*` storage-key registry.

## Conventions

- Design tokens only: no hardcoded colors; use `bg-card`, `text-muted-foreground`, etc.
- State that must survive reloads goes through `usePersistedState` with an `arvo:` key.
- Locale/date formatting happens in `useEffect` to avoid hydration mismatches.
- Files stay under ~250 lines; split by section into `components/`.

## Known follow-ups

`src/routes/_app.workspace.tsx` and `src/routes/_app.builder.tsx` still hold
their screens inline even though `domains/workspace/**` and
`domains/builder/**` contain the extracted component trees; converting those
two routes into thin wrappers is the remaining step of this refactor.
