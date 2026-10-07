import { createFileRoute } from "@tanstack/react-router";
import { SurfacePlaceholder } from "@/shared/components/surface-placeholder";
export const Route = createFileRoute("/_app/memory")({ component: () => <SurfacePlaceholder title="Memory" description="Your universal ArVO memory will live here." /> });
