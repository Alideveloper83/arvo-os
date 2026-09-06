import type { ChangeEvent } from "react";
import { toast } from "sonner";
import { usePersistedState } from "@/shared/hooks/use-persisted-state";
import { auth } from "@/infrastructure/auth";
import { storageKeys } from "@/infrastructure/persistence";

/**
 * The single identity abstraction: display name, avatar, email and initials.
 * Profile and Settings both consume this hook, so a change in one surface is
 * immediately visible in the other. Do not add a second identity hook.
 */
export function useIdentity() {
  const user = auth.get();
  const [name, setName] = usePersistedState(storageKeys.identity.name, user?.name ?? "Alex Karpov");
  const [avatar, setAvatar] = usePersistedState<string | null>(storageKeys.identity.avatar, null);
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
