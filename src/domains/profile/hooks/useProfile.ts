import { useNavigate } from "@tanstack/react-router";
import { useMemo } from "react";
import { toast } from "sonner";
import { getSupabaseAuth } from "@/infrastructure/auth";
import { providerErrorMessage } from "@/infrastructure/auth/auth-redirect";
import { useIdentity } from "@/shared/hooks/use-identity";
import { useProjectStats, useProjectSnapshots } from "@/app/read-models";
import { buildProfileStats } from "../data/profile.stats";

export function useProfile() {
  const identity = useIdentity();
  const navigate = useNavigate();

  const projects = useProjectStats();
  const snapshots = useProjectSnapshots();
  const activePins = projects.pinned;
  const stats = useMemo(() => buildProfileStats({
    projectCount: projects.total,
    tasksDone: snapshots.reduce((n, s) => n + s.tasksDone, 0),
    knowledgeCount: snapshots.reduce((n, s) => n + s.knowledgeCount, 0),
    memoryActive: snapshots.reduce((n, s) => n + s.memoryActive, 0),
  }), [projects.total, snapshots]);

  const logout = async () => {
    const result = await getSupabaseAuth().signOut();
    if (!result.ok) {
      toast.error(providerErrorMessage(result.error.message));
      return;
    }
    toast.success("Signed out");
    navigate({ to: "/login" });
  };

  return { ...identity, activePins, stats, logout };
}
