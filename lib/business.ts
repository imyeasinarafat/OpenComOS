import { mkdir, readFile, readdir, writeFile } from "fs/promises";
import path from "path";
import { logAudit } from "@/lib/audit";
import { openBotComplete } from "@/lib/openbot";

const DATA_DIR =
  process.env.OPENCOMOS_DATA_DIR ?? path.join(process.cwd(), "data");
const PLANS_DIR = path.join(DATA_DIR, "business");

export type PlanPhase = { title: string; steps: string[] };
export type BusinessPlan = {
  id: string;
  idea: string;
  created: string;
  verdict: string;
  research: string[];
  website: { domain_suggestions: string[]; stack: string[]; hosting: string };
  launch_checklist: string[];
  risks: string[];
  phases: PlanPhase[];
};

export type PlanSummary = { id: string; idea: string; created: string; verdict: string };

function plansDir(): string {
  return PLANS_DIR;
}

export async function listPlans(): Promise<PlanSummary[]> {
  let names: string[];
  try {
    names = await readdir(plansDir());
  } catch {
    return [];
  }
  const out: PlanSummary[] = [];
  for (const name of names.filter((n) => n.endsWith(".json"))) {
    try {
      const raw = await readFile(path.join(plansDir(), name), "utf8");
      const p = JSON.parse(raw) as BusinessPlan;
      out.push({ id: p.id, idea: p.idea, created: p.created, verdict: p.verdict });
    } catch {
      // torn file — skipped, never faked
    }
  }
  return out.sort((a, b) => (a.created < b.created ? 1 : -1));
}

export async function getPlan(id: string): Promise<BusinessPlan | null> {
  // id is a slug we generate; still harden against traversal
  if (!/^[a-z0-9-]+$/.test(id)) return null;
  try {
    const raw = await readFile(path.join(plansDir(), `${id}.json`), "utf8");
    return JSON.parse(raw) as BusinessPlan;
  } catch {
    return null;
  }
}

function slug(text: string): string {
  const base = text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|$)/g, "")
    .slice(0, 40);
  return `${base || "plan"}-${Date.now().toString(36)}`;
}

const SCHEMA_PROMPT = `You are the launch team of OpenComOS. The founder gives a business idea.
Respond with STRICT JSON only (no markdown fences, no commentary) matching exactly:
{
  "verdict": "one honest sentence on whether this is worth pursuing",
  "research": ["5-7 concrete research findings: market, competitors, pricing, customers"],
  "website": {
    "domain_suggestions": ["3 realistic domain name suggestions"],
    "stack": ["minimal honest tech stack choices with one-line reasons"],
    "hosting": "one concrete hosting recommendation with rough monthly cost"
  },
  "launch_checklist": ["8-10 ordered steps from idea to first customer, incl. domain purchase, server setup, payments"],
  "risks": ["3-5 real risks with mitigation"],
  "phases": [{"title": "phase name", "steps": ["concrete steps"]}] (3-4 phases)
}
If the idea is weak, say so honestly in "verdict". Do not invent numbers you cannot support.`;

export async function generatePlan(idea: string): Promise<BusinessPlan> {
  const raw = await openBotComplete([
    { role: "assistant", content: SCHEMA_PROMPT },
    { role: "user", content: idea },
  ]);

  // Strip accidental code fences before parsing.
  const cleaned = raw.replace(/```(?:json)?/g, "").trim();
  let parsed: unknown;
  try {
    parsed = JSON.parse(cleaned);
  } catch {
    throw new Error(
      "The runtime returned a plan that was not valid JSON. Try again with a more specific idea.",
    );
  }

  const p = parsed as Partial<BusinessPlan>;
  if (
    !p.research?.length ||
    !p.website ||
    !p.launch_checklist?.length ||
    !p.phases?.length
  ) {
    throw new Error("The runtime returned an incomplete plan. Try again.");
  }

  const plan: BusinessPlan = {
    id: slug(idea),
    idea,
    created: new Date().toISOString(),
    verdict: String(p.verdict ?? "—"),
    research: p.research.map(String),
    website: {
      domain_suggestions: (p.website.domain_suggestions ?? []).map(String),
      stack: (p.website.stack ?? []).map(String),
      hosting: String(p.website.hosting ?? "—"),
    },
    launch_checklist: p.launch_checklist.map(String),
    risks: (p.risks ?? []).map(String),
    phases: p.phases.map((ph) => ({
      title: String(ph?.title ?? "Phase"),
      steps: (ph?.steps ?? []).map(String),
    })),
  };

  await mkdir(plansDir(), { recursive: true });
  await writeFile(
    path.join(plansDir(), `${plan.id}.json`),
    JSON.stringify(plan, null, 2),
    "utf8",
  );
  await logAudit("business.plan_created", "agents", { id: plan.id, idea });
  return plan;
}
