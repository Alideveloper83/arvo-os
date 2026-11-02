/**
 * The signal that opens the command palette from anywhere in the shell without
 * importing the palette's React tree. Dispatched by `ShellContextMenu`, listened
 * to by `useCommandPalette` — one name, one owner, no repeated literal.
 *
 * The name deliberately avoids the `arvo:` prefix: that prefix is the storage-key
 * namespace owned by `infrastructure/persistence`, and a window event that looked
 * like a storage key would belong to two registries at once.
 */
export const OPEN_COMMAND_PALETTE_EVENT = "command-palette:open";
