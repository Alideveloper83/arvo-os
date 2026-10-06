import { createFileRoute } from "@tanstack/react-router";
import { SurfacePlaceholder } from "@/shared/components/surface-placeholder";
export const Route = createFileRoute("/_app/connections")({ component: () => <SurfacePlaceholder title="Connections" description="Manage services available across ArVO." /> });
