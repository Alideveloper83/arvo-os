import type { ChangeEvent } from "react";
import { toast } from "sonner";
import { auth } from "@/infrastructure/auth";
import {
  IDENTITY_WRITE_FAILURE,
  setIdentityAvatar,
  setIdentityName,
  useSyncedIdentity,
} from "@/shared/state/identity";

/**
 * The single identity abstraction: display name, avatar, email and initials.
 * Backed by the live shared/state/identity store, so Profile, Settings, the
 * sidebar and TopBar all stay in sync without a reload. Do not add a second
 * identity hook or a second identity key.
 */
export function useIdentity() {
  const { name, avatar } = useSyncedIdentity();
  const user = auth.get();
  const email = user?.email || "alex@arvo.dev";
  const initials = name.split(" ").map((n) => n[0]).join("").slice(0, 2).toUpperCase();

  const setName = (next: string) => {
    if (!setIdentityName(next)) toast.error(IDENTITY_WRITE_FAILURE);
  };

  const setAvatar = (next: string | null): boolean => {
    if (!setIdentityAvatar(next)) {
      toast.error(IDENTITY_WRITE_FAILURE);
      return false;
    }
    return true;
  };

  const uploadAvatar = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (setAvatar(String(reader.result))) toast.success("Avatar updated");
    };
    reader.readAsDataURL(file);
  };

  return { name, setName, avatar, setAvatar, initials, email, uploadAvatar };
}
