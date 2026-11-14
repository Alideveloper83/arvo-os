import { classifyRecords, readClassificationReport } from "./record-classifier.ts";

const input = {
  projects: [
    { id: "p1", origin: "user", userId: "u1" },
    { id: "p1", origin: "user", userId: "u1" },
    { id: "p2", name: "Student Budget Tracker" },
  ],
  tasks: [
    { id: "t1", projectId: "p1", origin: "user", userId: "u1" },
    { id: "t-orphan", projectId: "missing-project" },
  ],
  conversations: [{ id: "c1", origin: "system", userId: "u1" }],
  messages: [{ id: "m1", conversationId: "c1", origin: "user", userId: "u1" }],
  notifications: [{ id: "n1", origin: "system", taskCompletion: { taskId: "missing-task" } }],
  conflicting: [{ id: "x1", origin: "user", provenance: { origin: "fixture" } }],
};
const before = JSON.stringify(input);

const report = classifyRecords({
  sources: [
    { name: "projects", domain: "projects", records: input.projects },
    { name: "tasks", domain: "tasks", records: input.tasks },
    { name: "conversations", domain: "conversations", records: input.conversations },
    { name: "messages", domain: "messages", records: input.messages },
    { name: "notifications", domain: "notifications", records: input.notifications },
    { name: "conflicting", domain: "other", records: input.conflicting },
  ],
  retiredFixtureProjectIds: ["p2"],
});

if (JSON.stringify(input) !== before) throw new Error("classification mutated input");
if (report.counts["user-owned"] !== 3) throw new Error("unexpected user-owned count");
if (report.counts.system !== 2) throw new Error("unexpected system count");
if (report.counts.fixture !== 1) throw new Error("unexpected fixture count");
if (report.counts.ambiguous !== 3) throw new Error("unexpected ambiguous count");
if (!report.issues.some((issue) => issue.code === "duplicate-identifier")) throw new Error("duplicate was not reported");
if (!report.issues.some((issue) => issue.code === "orphaned-project-reference")) throw new Error("orphaned project was not reported");
if (!report.issues.some((issue) => issue.code === "orphaned-source-reference")) throw new Error("orphaned source was not reported");
if (!report.records.some((record) => record.reasonCode === "conflicting-provenance")) throw new Error("conflicting provenance was not classified");

const values: Record<string, string | null> = {
  v2: JSON.stringify({ version: 2, projects: input.projects, universalAgents: [], orphans: {} }),
  legacy: null,
  conversations: JSON.stringify(input.conversations),
  notifications: JSON.stringify(input.notifications),
};
let writes = 0;
const storageReport = readClassificationReport(
  { getItem: (key) => values[key] ?? null },
  { authoritative: "v2", legacy: "legacy", conversations: "conversations", notifications: "notifications" },
  [],
  ["p2"],
);
if (writes !== 0 || storageReport.records.length === 0) throw new Error("storage reader was not read-only");
