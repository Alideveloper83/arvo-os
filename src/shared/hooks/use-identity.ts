import type { ChangeEvent } from "react";
import { toast } from "sonner";
import { usePersistedState } from "@/shared/hooks/use-persisted-state";
import { auth } from "@/infrastructure/auth";

/**
 * Shared identity state (name/avatar) persisted under the `arvo:settings:*` keys.
 * Used by both the Profile and Settings domains so avatar/name stay in sync.
 */
export function useIdentity() {
  const user = auth.get();
  const [name, setName] = usePersistedState("arvo:settings:name", user?.name ?? "Alex Karpov");
  const [avatar, setAvatar] = usePersistedState<string | null>("arvo:settings:avatar", null);
  const email = user?.email || "alex@arvo.dev";
  const initials = name.split(" ").map((n) => n[0]).join("").slice(0, 2).toUpperCase();

  const uploadAvatar = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      setAvatar(String(reader.result));
      toast.success("Avatar updated");
    };
    reader.readAsDataURL(file);
  };

  return { name, setName, avatar, setAvatar, initials, email, uploadAvatar };
}
