import { Plus } from "lucide-react";
import { PageHeader } from "@/shared/components/page-header";
import { Button } from "@/shared/ui/button";
import { KnowledgeCollections } from "./KnowledgeCollections";
import { KnowledgeNotes } from "./KnowledgeNotes";
import { ProjectKnowledge } from "./ProjectKnowledge";

export function KnowledgeScreen({ projectId }: { projectId?: string }) {
  if (projectId) return <ProjectKnowledge projectId={projectId} />;

  return (
    <div>
      <PageHeader
        title="Knowledge"
        description="Your second brain · 142 notes · 64 sources"
        actions={<Button size="sm" className="h-8 gap-1.5"><Plus className="h-3.5 w-3.5" /> New note</Button>}
      />
      <div className="grid grid-cols-12 gap-0">
        <KnowledgeCollections />
        <KnowledgeNotes />
      </div>
    </div>
  );
}
