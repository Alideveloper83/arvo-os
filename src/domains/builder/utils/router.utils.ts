export function routeExplanation(prompt: string, chosen: string): { model: string; why: string } {
  const p = prompt.toLowerCase();
  const auto = chosen === "Auto";
  if (auto && (p.includes("ui") || p.includes("design") || p.includes("screen"))) return { model: "Lovable", why: "UI task detected — Lovable is best for full-stack React interfaces." };
  if (auto && (p.includes("code") || p.includes("bug") || p.includes("refactor"))) return { model: "Cursor", why: "Repo-aware coding task — Cursor has full-context tooling." };
  if (auto && (p.includes("research") || p.includes("competitor"))) return { model: "Gemini", why: "Broad research — Gemini's multimodal + long context is optimal." };
  if (auto && (p.includes("plan") || p.includes("roadmap") || p.includes("prd"))) return { model: "Claude", why: "Planning task — Claude excels at long-form reasoning." };
  if (auto) return { model: "GPT-5", why: "General purpose — GPT-5 chosen as default." };
  return { model: chosen, why: `You selected ${chosen} directly.` };
}
