import { createFileRoute } from "@tanstack/react-router";
import { SurfacePlaceholder } from "@/shared/components/surface-placeholder";
export const Route = createFileRoute("/_app/deployments")({ component: () => <SurfacePlaceholder title="Deployments" description="View deployment history across your projects." /> });
