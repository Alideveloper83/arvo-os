export {
  isBrowser,
  readJSON,
  writeJSON,
  writeJSONStrict,
  remove,
  readSessionJSON,
  writeSessionJSON,
  removeSession,
  readString,
  writeString,
} from "./storage";
export { STORAGE_NAMESPACE, storageKeys, key } from "./storage-keys";
export { createRevisionedDoc, type CommitResult, type CommitStatus, type RevisionedDoc } from "./revisioned";
export {
  readRawStrict,
  readParsedStrict,
  writeRawStrict,
  readBackEquals,
  type RawReadResult,
  type ParsedReadResult,
} from "./strict-storage";
export { locksAvailable, withExclusiveLock, getLockManager } from "./web-lock";
export { THEME_BOOT_SCRIPT } from "./boot-script";
