import {
  BriefcaseBusiness, Bug, Code2, FileText, Figma, Gauge, Github, GraduationCap,
  Heart, Instagram, KanbanSquare, Lightbulb, LineChart, Mail, Megaphone,
  NotebookPen, Palette, PenTool, PlaySquare, Rocket, Search, Settings2,
  ShieldCheck, Slack, Sparkles, Target, TicketCheck, TrendingUp, Users,
  Video, Youtube,
} from "lucide-react";
import type { OnboardingGoal, OnboardingTemplate, OnboardingTool, RoleConfig, OnboardingRoleId } from "./types";

const goal = (id: string, label: string, description: string, icon: OnboardingGoal["icon"]): OnboardingGoal => ({ id, label, description, icon });
const template = (id: string, label: string, description: string, icon: string): OnboardingTemplate => ({ id, label, description, icon });

export const TOOLS: OnboardingTool[] = [
  { id: "github", label: "GitHub", description: "Repositories, pull requests, and issues", icon: Github },
  { id: "vercel", label: "Vercel", description: "Deploy and monitor applications", icon: Rocket },
  { id: "supabase", label: "Supabase", description: "Data, auth, and backend services", icon: ShieldCheck },
  { id: "figma", label: "Figma", description: "Design files and product specs", icon: Figma },
  { id: "linear", label: "Linear", description: "Issues, cycles, and roadmaps", icon: KanbanSquare },
  { id: "youtube", label: "YouTube", description: "Video publishing and channel work", icon: Youtube },
  { id: "instagram", label: "Instagram", description: "Social publishing and audience work", icon: Instagram },
  { id: "tiktok", label: "TikTok", description: "Short-form video publishing", icon: Video },
  { id: "canva", label: "Canva", description: "Fast visual content creation", icon: Palette },
  { id: "google-drive", label: "Google Drive", description: "Files, documents, and shared assets", icon: FileText },
  { id: "google-calendar", label: "Google Calendar", description: "Schedule and protect your time", icon: Gauge },
  { id: "notion", label: "Notion", description: "Notes, docs, and planning", icon: NotebookPen },
  { id: "google-docs", label: "Google Docs", description: "Collaborative writing and research", icon: PenTool },
  { id: "slack", label: "Slack", description: "Team communication and updates", icon: Slack },
  { id: "stripe", label: "Stripe", description: "Payments and business operations", icon: TicketCheck },
];

const developerGoals = [
  goal("build-software", "Build software", "Ship products and useful features", Code2),
  goal("debug-code", "Debug code", "Find and resolve technical issues", Bug),
  goal("manage-repositories", "Manage repositories", "Keep codebases organized and moving", Github),
  goal("deploy-applications", "Deploy applications", "Move work safely into production", Rocket),
  goal("research-technologies", "Research technologies", "Compare tools and make better technical decisions", Search),
  goal("learn-programming", "Learn programming", "Build confidence with new technologies", GraduationCap),
];

const founderGoals = [
  goal("validate-idea", "Validate an idea", "Turn a hypothesis into evidence", Lightbulb),
  goal("build-product", "Build a product", "Move from concept to something people can use", Rocket),
  goal("research-market", "Research the market", "Understand the space and your opportunity", Search),
  goal("find-customers", "Find customers", "Create momentum with the right audience", Users),
  goal("manage-business", "Manage a business", "Keep important operating work in view", BriefcaseBusiness),
  goal("plan-growth", "Plan growth", "Choose the next high-leverage move", TrendingUp),
];

const creatorGoals = [
  goal("create-content", "Create content", "Turn ideas into publishable work", FileText),
  goal("grow-audience", "Grow audience", "Build a consistent relationship with people", Users),
  goal("plan-content", "Plan content", "Keep your publishing rhythm clear", NotebookPen),
  goal("edit-videos", "Edit videos", "Shape stories for every channel", Video),
  goal("manage-social", "Manage social media", "Coordinate posts and conversations", Instagram),
  goal("analyze-performance", "Analyze performance", "Learn what resonates and why", LineChart),
];

const studentGoals = [
  goal("study", "Study", "Make focused progress on your coursework", GraduationCap),
  goal("research", "Research", "Find, compare, and synthesize sources", Search),
  goal("organize-notes", "Organize notes", "Keep learning material easy to revisit", NotebookPen),
  goal("prepare-exams", "Prepare exams", "Turn a syllabus into a clear plan", Target),
  goal("write-assignments", "Write assignments", "Move from outline to finished work", PenTool),
  goal("learn-skills", "Learn skills", "Build a durable learning practice", Sparkles),
];

const agencyGoals = [
  goal("manage-clients", "Manage clients", "Keep relationships and next steps clear", Users),
  goal("deliver-projects", "Deliver projects", "Move client work from brief to done", TicketCheck),
  goal("coordinate-work", "Coordinate work", "Align people, tasks, and deadlines", Slack),
  goal("automate-workflows", "Automate workflows", "Remove repetitive operational work", Settings2),
  goal("grow-agency", "Grow the agency", "Build a healthier, more predictable business", TrendingUp),
  goal("track-performance", "Track performance", "Understand delivery and business health", LineChart),
];

export const ROLE_CONFIGS: RoleConfig[] = [
  { id: "developer", label: "Developer", description: "Ship products, manage code, and deploy with confidence.", icon: Code2, goals: developerGoals, recommendedTools: ["github", "vercel", "supabase", "figma", "linear"], recommendedTemplates: [template("react-typescript", "React + TypeScript", "A clean product foundation for shipping fast", "⚛️"), template("nextjs", "Next.js", "A full-stack web product starter", "▲"), template("api-backend", "API / Backend", "A focused home for services and infrastructure", "⌘") ] },
  { id: "founder", label: "Founder", description: "Run the important work from idea through growth.", icon: Rocket, goals: founderGoals, recommendedTools: ["notion", "slack", "google-drive", "github", "stripe"], recommendedTemplates: [template("startup", "Startup", "Roadmap, validation, and growth in one place", "🚀"), template("product", "Product", "A focused operating system for a product", "🧭"), template("market-research", "Market Research", "Sources, insights, and decisions", "🔎")] },
  { id: "creator", label: "Creator", description: "Make, publish, and learn from your creative work.", icon: Palette, goals: creatorGoals, recommendedTools: ["youtube", "instagram", "tiktok", "canva", "google-drive"], recommendedTemplates: [template("youtube-channel", "YouTube Channel", "Plan videos, production, and publishing", "▶️"), template("content-brand", "Content Brand", "A home for your voice and content system", "🎨"), template("campaign", "Campaign", "Coordinate a launch across channels", "📣")] },
  { id: "student", label: "Student", description: "Learn faster, organize your thinking, and finish strong.", icon: GraduationCap, goals: studentGoals, recommendedTools: ["google-drive", "google-calendar", "notion", "google-docs"], recommendedTemplates: [template("course", "Course", "Syllabus, notes, and assignments", "📚"), template("research-project", "Research Project", "Sources, synthesis, and milestones", "🔬"), template("study-plan", "Study Plan", "A clear weekly learning rhythm", "🎓")] },
  { id: "agency", label: "Agency", description: "Deliver excellent client work without losing the bigger picture.", icon: BriefcaseBusiness, goals: agencyGoals, recommendedTools: ["slack", "notion", "linear", "google-drive", "github"], recommendedTemplates: [template("client-project", "Client Project", "Brief, delivery, and client-ready outcomes", "💼"), template("agency-workspace", "Agency Workspace", "Operations, delivery, and growth", "🏢"), template("operations", "Operations", "Repeatable systems for a growing team", "⚙️")] },
];

export const ALL_TEMPLATES: OnboardingTemplate[] = [template("blank", "Blank", "Start from a clean slate", "✨")];

export function getRoleConfig(id: string) { return ROLE_CONFIGS.find((role) => role.id === id as OnboardingRoleId); }
export function getGoalsForRoles(roleIds: string[]) { return uniqueBy(roleIds.flatMap((id) => getRoleConfig(id)?.goals ?? []), (item) => item.id); }
export function getToolsForRoles(roleIds: string[]) { return uniqueBy(roleIds.flatMap((id) => getRoleConfig(id)?.recommendedTools ?? []).map((id) => TOOLS.find((tool) => tool.id === id)).filter((tool): tool is OnboardingTool => !!tool), (item) => item.id); }
export function getTemplatesForRoles(roleIds: string[]) { return [...ALL_TEMPLATES, ...uniqueBy(roleIds.flatMap((id) => getRoleConfig(id)?.recommendedTemplates ?? []), (item) => item.id)]; }
function uniqueBy<T>(items: T[], key: (item: T) => string) { return [...new Map(items.map((item) => [key(item), item])).values()]; }