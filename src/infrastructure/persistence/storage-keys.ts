/**
 * Single source of truth for every browser-storage key used by Arvo.
 *
 * Nothing outside this file should contain a storage-key literal: features ask
 * for `storageKeys.<area>.<name>` so the full set of persisted state is
 * greppable in one place and collisions are impossible.
 *
 * Keys are namespaced with `arvo:` via `key()`. Two entries (`auth`,
 * `onboarding`) use a dot separator and `theme` has no namespace at all —
 * they predate the helper and are kept verbatim so existing sessions and theme
 * preferences survive.
 */
export const STORAGE_NAMESPACE = "arvo";

/** Build a namespaced key, e.g. `key("settings", "name") → "arvo:settings:name"`. */
export const key = (...parts: string[]) => [STORAGE_NAMESPACE, ...parts].join(":");

export const storageKeys = {
  /** Mock session user (legacy dot-separated key). */
  auth: "arvo.auth",
  /** Onboarding progress (legacy dot-separated key). */
  onboarding: "arvo.onboarding",
  /** Active theme, stored as a raw string (legacy un-namespaced key). */
  theme: "xos-theme",

  /** Shared identity — see `shared/hooks/use-identity.ts`. */
  identity: {
    name: key("settings", "name"),
    avatar: key("settings", "avatar"),
  },

  home: {
    reviewed: key("home", "reviewed"),
  },

  /** Lightweight read-state for the Inbox feed — ids only, never event copies. */
  inbox: {
    read: key("inbox", "read"),
  },

  notifications: key("notifications"),

  projects: {
    /**
     * Legacy unified registry (v1 payload). After cutover this is a migration
     * source and preserved recovery snapshot only — never written, never read as
     * a fallback, never re-imported once the authoritative destination exists.
     */
    unified: key("project-registry"),
    /** Versioned authoritative registry (v2 document): the single live source. */
    authoritative: key("project-registry", "v2"),
    /**
     * Cutover success marker. Its presence means migration completed; if the
     * authoritative document later disappears, this blocks any automatic
     * re-import from the legacy source.
     */
    cutover: key("project-registry", "v2", "cutover"),
    /** v1 project-meta registry — read-only migration bridge. */
    registry: key("projects"),
    /** Legacy pre-consolidation key, read only to migrate into the registry. */
    created: key("projects", "created"),
  },

  conversations: {
    /** Authoritative registry: seeded + created + every chat mutation. */
    registry: key("conversations"),
  },

  workspace: {
    /**
     * Unsent composer text, per chat, for this tab only. sessionStorage-backed by
     * design: `sessionStorage` survives a reload but dies with the tab, which is
     * exactly the lifetime of a draft nobody asked the browser to keep.
     */
    drafts: key("workspace", "drafts"),
    /**
     * Which side rails the reader closed, for this tab. Same lifetime as a draft:
     * a reload keeps the layout the reader chose, a new tab starts from the
     * default. It is a preference about a tab, not data about a chat, so it never
     * enters the conversation registry.
     */
    rails: key("workspace", "rails"),
  },

  /** Legacy flat entity keys — read only by the registry migration, never written. */
  tasks: {
    board: key("tasks"),
  },

  knowledge: {
    items: key("knowledge"),
  },

  memory: {
    items: key("memory"),
  },

  agents: {
    roster: key("agents"),
  },

  commandPalette: {
    recents: key("cmd-recents"),
    history: key("cmd-history"),
  },

  settings: {
    tab: key("settings", "tab"),
    timezone: key("settings", "tz"),
    reduceMotion: key("settings", "reduceMotion"),
    compact: key("settings", "compact"),
    defaultModel: key("settings", "defaultModel"),
    defaultMode: key("settings", "defaultMode"),
    autoRoute: key("settings", "autoRoute"),
    memory: key("settings", "memory"),
    connections: key("settings", "connections"),
    notifications: key("settings", "notifications"),
    keyboardEnabled: key("settings", "keyboard", "enabled"),
    builder: {
      autoSave: key("settings", "builder", "autoSave"),
      concurrency: key("settings", "builder", "concurrency"),
      pauseOnError: key("settings", "builder", "pauseOnError"),
    },
  },

  /**
   * Builder state is scoped per build id, so `/builder/1` and `/builder/2`
   * never share persisted state. See `domains/builder/data/build-context.ts`.
   */
  builder: (buildId: string, part: string) => key("builder", buildId, part),
} as const;
