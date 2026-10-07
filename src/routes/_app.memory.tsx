import { createFileRoute } from "@tanstack/react-router";
import { MemoryHub } from "@/domains/memory/components/MemoryHub";
export const Route = createFileRoute("/_app/memory")({ component: MemoryHub });
