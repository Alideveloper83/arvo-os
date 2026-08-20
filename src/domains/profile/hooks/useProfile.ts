import { useNavigate } from "@tanstack/react-router";
import { toast } from "sonner";
import { auth } from "@/infrastructure/auth";
import { useIdentity } from "@/shared/hooks/use-identity";
import { initialProjects } from "@/domains/projects";
import { buildProfileStats } from "../data/profile.stats";

export function useProfile() {
  const identity = useIdentity();
  const navigate = useNavigate();

  const activePins = initialProjects.filter((p) => p.pinned && !p.archived);
  const stats = buildProfileStats(initialProjects.length);

  const logout = () => {
    auth.clear();
    toast.success("Signed out");
    navigate({ to: "/login" });
  };

  return { ...identity, activePins, stats, logout };
}
