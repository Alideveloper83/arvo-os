import { useNavigate } from "@tanstack/react-router";
import { useMemo } from "react";
import { toast } from "sonner";
import { auth } from "@/infrastructure/auth";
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

  const logout = () => {
    auth.clear();
    toast.success("Signed out");
    navigate({ to: "/login" });
  };

  return { ...identity, activePins, stats, logout };
}
