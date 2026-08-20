import type { useNavigate } from "@tanstack/react-router";
import { ProjectNavGroups } from "@/domains/projects";

/** Shell-level composition wrapper; project data/actions live in the projects domain. */
export function ProjectGroups({
  pathname,
  navigate,
}: {
  pathname: string;
  navigate: ReturnType<typeof useNavigate>;
}) {
  return <ProjectNavGroups pathname={pathname} navigate={navigate} />;
}
