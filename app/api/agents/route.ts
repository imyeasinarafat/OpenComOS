import { NextResponse } from "next/server";
import { getAgentRoster } from "@/lib/agents";
import { listOpenBotTools, OpenBotNotConfiguredError } from "@/lib/openbot";

export const dynamic = "force-dynamic";

export async function GET() {
  const roster = getAgentRoster();

  let status: "connected" | "disconnected";
  let tools: { name: string; description?: string }[] = [];
  try {
    tools = await listOpenBotTools();
    status = "connected";
  } catch (err) {
    if (!(err instanceof OpenBotNotConfiguredError) && process.env.NODE_ENV !== "production") {
      console.error("OpenBot discovery failed:", err);
    }
    status = "disconnected";
  }

  return NextResponse.json({ roster, runtime: { status, tools } });
}
