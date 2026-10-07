import type { Agent } from "../types/agent.types";

/**
 * Seed roster for the agent system. Universal agents belong to no project;
 * project agents are isolated by `projectId`. Task, knowledge and memory
 * references point at the real seed ids of those stores — this file never
 * duplicates their data.
 */
export const seedAgents: Agent[] = [
  // ── Universal ──────────────────────────────────────────────────────────
  {
    id: "ag-research", name: "Research Agent", scope: "universal", role: "Research",
    description: "Tracks sources, compares options and turns findings into decisions the team can act on.",
    specialization: "Market and product research", status: "active", icon: "search",
    capabilities: ["Research", "Analysis", "Summarization", "Source tracing"],
    skills: ["Web Research", "Document Analysis"],
    assignedTaskIds: [], knowledgeAccess: [], memoryAccess: [],
    activity: [
      { id: "av-r1", kind: "config", text: "Added skill \"Web Research\"", at: "2026-10-04T10:12:00Z" },
      { id: "av-r2", kind: "config", text: "Agent activated", at: "2026-08-14T09:00:00Z" },
      { id: "av-r3", kind: "config", text: "Agent created", at: "2026-08-12T15:30:00Z" },
    ],
    createdAt: "2026-08-12T15:30:00Z", updatedAt: "2026-10-04T10:12:00Z", lastActiveAt: "2026-10-07T07:35:00Z",
  },
  {
    id: "ag-pm", name: "Project Manager", scope: "universal", role: "Management",
    description: "Keeps roadmaps current, turns goals into tasks and reports progress across every project.",
    specialization: "Planning and coordination", status: "active", icon: "clipboard",
    capabilities: ["Planning", "Coordination", "Reporting", "Estimation"],
    skills: ["Roadmap Planning", "Status Reporting"],
    assignedTaskIds: [], knowledgeAccess: [], memoryAccess: [],
    activity: [
      { id: "av-p1", kind: "config", text: "Capability \"Estimation\" added", at: "2026-10-02T08:20:00Z" },
      { id: "av-p2", kind: "config", text: "Agent created", at: "2026-08-12T15:40:00Z" },
    ],
    createdAt: "2026-08-12T15:40:00Z", updatedAt: "2026-10-02T08:20:00Z", lastActiveAt: "2026-10-07T07:58:00Z",
  },
  {
    id: "ag-dev", name: "Developer Agent", scope: "universal", role: "Development",
    description: "Implements features end to end: scaffolds, wires, tests and fixes before handing off for review.",
    specialization: "Implementation and debugging", status: "active", icon: "code",
    capabilities: ["Implementation", "Code review", "Debugging", "Testing"],
    skills: ["Code Analysis", "Test Generation"],
    assignedTaskIds: [], knowledgeAccess: [], memoryAccess: [],
    activity: [
      { id: "av-d1", kind: "config", text: "Skill \"Test Generation\" enabled", at: "2026-09-28T11:05:00Z" },
      { id: "av-d2", kind: "config", text: "Agent created", at: "2026-08-12T16:00:00Z" },
    ],
    createdAt: "2026-08-12T16:00:00Z", updatedAt: "2026-09-28T11:05:00Z", lastActiveAt: "2026-10-07T08:02:00Z",
  },
  {
    id: "ag-writer", name: "Writer Agent", scope: "universal", role: "Writing",
    description: "Drafts and sharpens product copy, docs and release notes in the project's voice.",
    specialization: "Docs and release notes", status: "idle", icon: "pen",
    capabilities: ["Drafting", "Editing", "Documentation"],
    skills: ["Release Notes", "Document Analysis"],
    assignedTaskIds: [], knowledgeAccess: [], memoryAccess: [],
    activity: [{ id: "av-w1", kind: "config", text: "Agent created", at: "2026-09-02T13:00:00Z" }],
    createdAt: "2026-09-02T13:00:00Z", updatedAt: "2026-09-02T13:00:00Z", lastActiveAt: "2026-10-05T16:40:00Z",
  },
  {
    id: "ag-designer", name: "Designer Agent", scope: "universal", role: "Design",
    description: "Explores interface directions and keeps component libraries consistent across surfaces.",
    specialization: "Interfaces and design systems", status: "idle", icon: "palette",
    capabilities: ["UI design", "Design systems", "Prototyping"],
    skills: ["UI Review"],
    assignedTaskIds: [], knowledgeAccess: [], memoryAccess: [],
    activity: [{ id: "av-g1", kind: "config", text: "Agent created", at: "2026-09-05T10:30:00Z" }],
    createdAt: "2026-09-05T10:30:00Z", updatedAt: "2026-09-05T10:30:00Z", lastActiveAt: "2026-10-04T09:10:00Z",
  },
  {
    id: "ag-qa", name: "QA Agent", scope: "universal", role: "QA",
    description: "Plans regression passes and audits interfaces for accessibility before anything ships.",
    specialization: "Quality and accessibility", status: "paused", icon: "shield",
    capabilities: ["Test planning", "Regression", "Accessibility audit"],
    skills: ["Test Generation"],
    assignedTaskIds: [], knowledgeAccess: [], memoryAccess: [],
    activity: [
      { id: "av-q1", kind: "config", text: "Agent paused", at: "2026-10-01T12:00:00Z" },
      { id: "av-q2", kind: "config", text: "Agent created", at: "2026-09-08T09:15:00Z" },
    ],
    createdAt: "2026-09-08T09:15:00Z", updatedAt: "2026-10-01T12:00:00Z", lastActiveAt: "2026-09-30T18:25:00Z",
  },

  // ── Arvo Platform (p1) ─────────────────────────────────────────────────
  {
    id: "ag-p1-pm", name: "Platform PM", scope: "project", projectId: "p1", role: "Management",
    description: "Drives the platform sprint: keeps the PRD honest, slices work into tasks and flags drift early.",
    specialization: "Sprint driving", status: "active", icon: "clipboard",
    capabilities: ["Planning", "Coordination", "Reporting"],
    skills: ["Roadmap Planning", "Status Reporting"],
    assignedTaskIds: ["t3", "t12"],
    knowledgeAccess: ["k2", "k3"], memoryAccess: ["m1", "m4"],
    activity: [
      { id: "av-pp1", kind: "config", text: "Assigned task \"Draft public API spec\"", at: "2026-10-06T09:30:00Z" },
      { id: "av-pp2", kind: "config", text: "Agent created", at: "2026-09-15T10:00:00Z" },
    ],
    createdAt: "2026-09-15T10:00:00Z", updatedAt: "2026-10-06T09:30:00Z", lastActiveAt: "2026-10-07T07:44:00Z",
  },
  {
    id: "ag-p1-frontend", name: "Frontend Developer", scope: "project", projectId: "p1", role: "Development",
    description: "Owns workspace surfaces and shared components, from navigation rails to drawer behavior.",
    specialization: "Workspace surfaces", status: "active", icon: "code",
    capabilities: ["Implementation", "Debugging", "Testing"],
    skills: ["Code Analysis", "Test Generation"],
    assignedTaskIds: ["t5", "t6", "t7", "t11"],
    knowledgeAccess: ["k1", "k2"], memoryAccess: ["m2", "m5", "m7"],
    activity: [
      { id: "av-fp1", kind: "config", text: "Assigned task \"Wire up project routes\"", at: "2026-10-06T14:05:00Z" },
      { id: "av-fp2", kind: "config", text: "Capabilities updated", at: "2026-10-03T08:40:00Z" },
      { id: "av-fp3", kind: "config", text: "Agent created", at: "2026-09-16T09:00:00Z" },
    ],
    createdAt: "2026-09-16T09:00:00Z", updatedAt: "2026-10-06T14:05:00Z", lastActiveAt: "2026-10-07T08:05:00Z",
  },
  {
    id: "ag-p1-research", name: "Research Agent", scope: "project", projectId: "p1", role: "Research",
    description: "Sweeps vendor options for platform infrastructure and writes up the trade-offs.",
    specialization: "Vendor and architecture research", status: "idle", icon: "search",
    capabilities: ["Research", "Analysis", "Summarization"],
    skills: ["Web Research", "Document Analysis"],
    assignedTaskIds: ["t1"],
    knowledgeAccess: ["k4"], memoryAccess: ["m13"],
    activity: [{ id: "av-rp1", kind: "config", text: "Agent created", at: "2026-09-20T11:00:00Z" }],
    createdAt: "2026-09-20T11:00:00Z", updatedAt: "2026-09-20T11:00:00Z", lastActiveAt: "2026-10-06T13:20:00Z",
  },

  // ── Student Budget Tracker (p2) ────────────────────────────────────────
  {
    id: "ag-p2-product", name: "Product Agent", scope: "project", projectId: "p2", role: "Management",
    description: "Holds the demo plan: scopes releases, tracks open questions and keeps the roadmap student-first.",
    specialization: "Scope and demo planning", status: "active", icon: "clipboard",
    capabilities: ["Planning", "Coordination", "Reporting"],
    skills: ["Roadmap Planning"],
    assignedTaskIds: ["t9"],
    knowledgeAccess: ["k7", "k8"], memoryAccess: ["m8", "m9"],
    activity: [{ id: "av-bp1", kind: "config", text: "Agent created", at: "2026-09-19T09:40:00Z" }],
    createdAt: "2026-09-19T09:40:00Z", updatedAt: "2026-09-19T09:40:00Z", lastActiveAt: "2026-10-07T06:50:00Z",
  },
  {
    id: "ag-p2-dev", name: "Developer Agent", scope: "project", projectId: "p2", role: "Development",
    description: "Works the offline-first path: sync snapshots, budget math and retry logic on flaky campus wifi.",
    specialization: "Offline-first sync", status: "idle", icon: "code",
    capabilities: ["Implementation", "Debugging"],
    skills: ["Code Analysis"],
    assignedTaskIds: ["t8"],
    knowledgeAccess: ["k7"], memoryAccess: ["m9", "m10"],
    activity: [
      { id: "av-bd1", kind: "config", text: "Assigned task \"Implement agent retry logic\"", at: "2026-10-05T10:15:00Z" },
      { id: "av-bd2", kind: "config", text: "Agent created", at: "2026-09-19T09:55:00Z" },
    ],
    createdAt: "2026-09-19T09:55:00Z", updatedAt: "2026-10-05T10:15:00Z", lastActiveAt: "2026-10-06T17:30:00Z",
  },
  {
    id: "ag-p2-qa", name: "QA Agent", scope: "project", projectId: "p2", role: "QA",
    description: "Runs the accessibility and connection-link passes before every demo build.",
    specialization: "Connection and link testing", status: "paused", icon: "shield",
    capabilities: ["Test planning", "Accessibility audit"],
    skills: ["Test Generation"],
    assignedTaskIds: ["t2"],
    knowledgeAccess: ["k8"], memoryAccess: ["m10"],
    activity: [
      { id: "av-bq1", kind: "config", text: "Agent paused", at: "2026-10-02T15:00:00Z" },
      { id: "av-bq2", kind: "config", text: "Agent created", at: "2026-09-22T13:10:00Z" },
    ],
    createdAt: "2026-09-22T13:10:00Z", updatedAt: "2026-10-02T15:00:00Z", lastActiveAt: "2026-10-03T11:20:00Z",
  },

  // ── ExamReady (p3) ─────────────────────────────────────────────────────
  {
    id: "ag-p3-growth", name: "Growth Researcher", scope: "project", projectId: "p3", role: "Research",
    description: "Studies retention benchmarks and nudge experiments for the exam-prep launch.",
    specialization: "Retention and engagement", status: "draft", icon: "chart",
    capabilities: ["Research", "Analysis"],
    skills: ["Data Summaries"],
    assignedTaskIds: [],
    knowledgeAccess: ["k9"], memoryAccess: ["m11"],
    activity: [{ id: "av-eg1", kind: "config", text: "Agent created", at: "2026-10-05T12:00:00Z" }],
    createdAt: "2026-10-05T12:00:00Z", updatedAt: "2026-10-05T12:00:00Z",
  },
];
