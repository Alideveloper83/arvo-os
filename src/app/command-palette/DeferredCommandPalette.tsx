import { useEffect, useState } from "react";
import { readJSON, storageKeys } from "@/infrastructure/persistence";
import { OPEN_COMMAND_PALETTE_EVENT } from "./events";

type LoadedCommandPalette = typeof import("./CommandPalette")["CommandPalette"];

export function DeferredCommandPalette() {
  const [CommandPalette, setCommandPalette] = useState<LoadedCommandPalette | null>(null);

  useEffect(() => {
    if (CommandPalette) return;

    let cancelled = false;
    let loading: Promise<void> | undefined;

    const load = () => {
      loading ??= import("./CommandPalette").then(({ CommandPalette: Loaded }) => {
        if (!cancelled) setCommandPalette(() => Loaded);
      });
      return loading;
    };

    const open = () => {
      void load().then(() => {
        if (!cancelled) window.setTimeout(() => window.dispatchEvent(new CustomEvent(OPEN_COMMAND_PALETTE_EVENT)), 0);
      });
    };

    const onKey = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        if (!readJSON(storageKeys.settings.keyboardEnabled, true)) return;
        event.preventDefault();
        open();
      }
    };

    window.addEventListener("keydown", onKey);
    window.addEventListener(OPEN_COMMAND_PALETTE_EVENT, open);
    return () => {
      cancelled = true;
      window.removeEventListener("keydown", onKey);
      window.removeEventListener(OPEN_COMMAND_PALETTE_EVENT, open);
    };
  }, [CommandPalette]);

  return CommandPalette ? <CommandPalette /> : null;
}
