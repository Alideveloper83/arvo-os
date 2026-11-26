import { useProjectsState } from "../hooks/useProjectsState";
import { ProjectsToolbar } from "./ProjectsToolbar";
import { ProjectsGrid } from "./ProjectsGrid";
import { NewProjectDialog } from "./NewProjectDialog";
import { ProjectsOverviewHeader } from "./ProjectsOverviewHeader";

export function ProjectsScreen() {
  const {
    q,
    setQ,
    status,
    setStatus,
    openNew,
    setOpenNew,
    view,
    setView,
    filtered,
    counts,
    addProject,
  } = useProjectsState();

  return (
    <div className="flex flex-col">
      <ProjectsOverviewHeader counts={counts} onCreate={() => setOpenNew(true)} />

      <ProjectsToolbar
        q={q}
        setQ={setQ}
        status={status}
        setStatus={setStatus}
        counts={counts}
        view={view}
        setView={setView}
      />

      <div className="mx-auto w-full max-w-[1400px] p-4 sm:p-6">
        <ProjectsGrid filtered={filtered} view={view} q={q} onCreate={() => setOpenNew(true)} />
      </div>

      <NewProjectDialog open={openNew} onOpenChange={setOpenNew} onCreate={addProject} />
    </div>
  );
}
