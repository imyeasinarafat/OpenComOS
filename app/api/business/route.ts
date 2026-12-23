import { NextResponse } from "next/server";
import { listPlans } from "@/lib/business";
import { logAudit } from "@/lib/audit";
import { generatePlan } from "@/lib/business";
import { OpenBotNotConfiguredError } from "@/lib/openbot";

export const dynamic = "force-dynamic";
export const maxDuration = 120;

export async function GET() {
  const plans = await listPlans();
  return NextResponse.json({ plans });
}

export async function POST(req: Request) {
  let idea: unknown;
  try {
    ({ idea } = (await req.json()) as { idea?: unknown });
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }
  if (typeof idea !== "string" || idea.trim().length < 10) {
    return NextResponse.json(
      { error: "`idea` must be a string of at least 10 characters describing the business." },
      { status: 400 },
    );
  }

  await logAudit("business.request", "user", { idea: idea.trim() });

  try {
    const plan = await generatePlan(idea.trim());
    return NextResponse.json({ plan }, { status: 201 });
  } catch (err) {
    if (err instanceof OpenBotNotConfiguredError) {
      await logAudit("business.error", "system", { reason: "runtime-not-configured" });
      return NextResponse.json({ error: err.message }, { status: 503 });
    }
    const message = err instanceof Error ? err.message : String(err);
    await logAudit("business.error", "system", { reason: message });
    return NextResponse.json({ error: message }, { status: 502 });
  }
}
