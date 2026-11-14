import type { Conversation } from "../types/workspace.types";
import type { LucideIcon } from "lucide-react";
import { Search as SearchIcon, BookOpen, Eye, ListChecks } from "lucide-react";

/**
 * The two demo chats a first-run browser adopts. Timestamps are real instants
 * calculated when the module loads, so the rail's read-time bucketing puts them
 * where a live chat would sit instead of trusting a stored label. Superseded
 * samples are pruned by id from a browser that persisted them (`utils/seed-prune`),
 * and every reply here is canned local text — the thread says so.
 */
const minutesAgo = (minutes: number) => new Date(Date.now() - minutes * 60_000).toISOString();

export const initialConversations: Conversation[] = [
  {
    id: "sample-roadmap",
    title: "Turn this quarter into a six-week roadmap",
    pinned: false,
    updatedAt: minutesAgo(6),
    createdAt: minutesAgo(50),
    preview: "Here's a six-week shape you can actually hold:",
    messages: [
      {
        id: "sample-roadmap-user",
        role: "user",
        content: "Break the quarter into a six-week roadmap with a first concrete action.",
        createdAt: minutesAgo(50),
      },
      {
        id: "sample-roadmap-reply",
        role: "assistant",
        content:
          "Here's a six-week shape you can actually hold:\n\n" +
          "## Discovery (week 1-2)\n" +
          "- Interview **five** teams already running this workflow\n" +
          "- Write down the one job the product has to do better\n\n" +
          "## Build (week 3-5)\n" +
          "- Ship the smallest version that a real team would keep using\n" +
          "- Instrument it: `npm run build` then watch the activation funnel\n\n" +
          "## Launch (week 6)\n" +
          "- Three named design partners, not a waitlist\n\n" +
          "The first concrete action is booking those five interviews this week.\n" +
          "See https://arvo.dev for the operating model behind this.",
        createdAt: minutesAgo(6),
        artifact: {
          id: "sample-roadmap-artifact",
          type: "document",
          title: "Six-week roadmap",
          body:
            "# Six-week roadmap\n\n" +
            "## Discovery\n- Five interviews with teams running the workflow today\n" +
            "- One job the product must do better, written down\n\n" +
            "## Build\n- Smallest version a real team would keep using\n" +
            "- Activation funnel instrumented from day one\n\n" +
            "## Launch\n- Three named design partners\n- Weekly review against the funnel\n\n" +
            "## Non-goals\n- Multiplayer editing\n- A hosted backend before local persistence is proven",
        },
      },
    ],
  },
  {
    id: "sample-scope",
    title: "Scope the Arvo Platform MVP",
    pinned: true,
    updatedAt: minutesAgo(70),
    createdAt: minutesAgo(140),
    projectId: "p1",
    project: "Arvo Platform",
    preview: "A v1 built around one thing: everything about a project in one place.",
    messages: [
      {
        id: "sample-scope-user",
        role: "user",
        content: "Help me scope the Arvo Platform MVP.",
        createdAt: minutesAgo(140),
      },
      {
        id: "sample-scope-reply",
        role: "assistant",
        content:
          "A v1 built around one thing: **everything about a project in one place**.\n\n" +
          "- Projects — one workspace per project, its tasks scoped inside it\n" +
          "- Agents — a shared pool plus per-project agents, each observable\n" +
          "- Knowledge — notes, decisions and research attached to the project\n\n" +
          "Everything else (Forge, deployments, integrations) waits until local\n" +
          "persistence is proven. Tell me which of the three to open first.",
        createdAt: minutesAgo(70),
      },
    ],
  },
];


/**
 * Prompts an empty thread offers. Clicking one only writes into the composer:
 * nothing here sends on the user’s behalf, and nothing here claims a capability
 * the demo does not have.
 */
export const EXAMPLE_PROMPTS: { icon: LucideIcon; text: string }[] = [
  { icon: ListChecks, text: "Draft a plan for the next milestone in this project" },
  { icon: SearchIcon, text: "Summarise what these chats cover so far" },
  { icon: BookOpen, text: "Explain how these conversations are stored in this browser" },
  { icon: Eye, text: "Review this prompt for anything missing before I send it" },
];
