import { useNavigate } from "@tanstack/react-router";
import { toast } from "sonner";
import { auth } from "@/infrastructure/auth";
import { useIdentity } from "@/shared/hooks/use-identity";
import { useProjectStats } from "@/app/read-models";
import { buildProfileStats } from "../data/profile.stats";

export function useProfile() {
  const identity = useIdentity();
  const navigate = useNavigate();

  const projects = useProjectStats();
  const activePins = projects.pinned;
  const stats = buildProfileStats(projects.total);

  const logout = () => {
    auth.clear();
    toast.success("Signed out");
    navigate({ to: "/login" });
  };

  return { ...identity, activePins, stats, logout };
}
