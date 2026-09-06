import { createFileRoute } from "@tanstack/react-router";
import { SkillsScreen } from "@/domains/skills";

export const Route = createFileRoute("/_app/skills")({
  head: () => ({ meta: [{ title: "Skills — Arvo" }] }),
  component: SkillsScreen,
});
