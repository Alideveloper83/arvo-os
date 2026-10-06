import { createFileRoute } from "@tanstack/react-router";
import { SurfacePlaceholder } from "@/shared/components/surface-placeholder";
export const Route = createFileRoute("/_app/agents")({ component: () => <SurfacePlaceholder title="Agents" description="Manage and discover agents across ArVO." /> });
