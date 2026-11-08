import { useEffect, useState, type Dispatch, type SetStateAction } from "react";
import { readSessionJSON, storageKeys, writeSessionJSON } from "@/infrastructure/persistence";

const KEY = storageKeys.workspace.rails;

type Rails = { left: boolean; right: boolean };
const DEFAULTS: Rails = { left: true, right: true };

/** Only a record this hook wrote can come back; anything else restarts at the defaults. */
function isRails(value: unknown): value is Rails {
  return (
    !!value &&
    typeof value === "object" &&
    typeof (value as Rails).left === "boolean" &&
    typeof (value as Rails).right === "boolean"
  );
}

/**
 * The conversation rail and the context rail, remembered for this tab.
 *
 * Hiding a rail is a choice about how this reader wants the screen arranged, so
 * it has to outlive a reload — and it must not travel to the next tab, where a
 * different window may have a different size. sessionStorage is the only browser
 * store with exactly that lifetime, and the layout is not data worth a registry
 * write.
 */
export function useSessionRails(): {
  leftOpen: boolean;
  rightOpen: boolean;
  setLeftOpen: Dispatch<SetStateAction<boolean>>;
  setRightOpen: Dispatch<SetStateAction<boolean>>;
} {
  const [rails, setRails] = useState<Rails>(() => {
    const stored = readSessionJSON<Rails | null>(KEY, null);
    return isRails(stored) ? stored : DEFAULTS;
  });

  useEffect(() => {
    writeSessionJSON(KEY, rails);
  }, [rails]);

  return {
    leftOpen: rails.left,
    rightOpen: rails.right,
    setLeftOpen: (next) => setRails((prev) => ({ ...prev, left: resolve(next, prev.left) })),
    setRightOpen: (next) => setRails((prev) => ({ ...prev, right: resolve(next, prev.right) })),
  };
}

function resolve(next: SetStateAction<boolean>, prev: boolean): boolean {
  return typeof next === "function" ? next(prev) : next;
}
