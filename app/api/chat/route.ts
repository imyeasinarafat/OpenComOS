import { NextResponse } from "next/server";
import { logAudit } from "@/lib/audit";
import { getAgentRoster } from "@/lib/agents";
import { openBotGroupChat, OpenBotNotConfiguredError } from "@/lib/openbot";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  let message: unknown;
  try {
    ({ message } = (await req.json()) as { message?: unknown });
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  if (typeof message !== "string" || !message.trim()) {
    return NextResponse.json({ error: "`message` must be a non-empty string." }, { status: 400 });
  }

  await logAudit("chat.request", "user", { message });

  try {
    const reply = await openBotGroupChat(message, getAgentRoster());
    await logAudit("chat.reply", "openbot", { preview: reply.slice(0, 500) });
    return NextResponse.json({ reply });
  } catch (err) {
    if (err instanceof OpenBotNotConfiguredError) {
      await logAudit("chat.error", "system", { reason: "runtime-not-configured" });
      return NextResponse.json(
        { error: err.message },
        { status: 503 },
      );
    }
    await logAudit("chat.error", "system", {
      reason: err instanceof Error ? err.message : String(err),
    });
    return NextResponse.json(
      { error: "Agent runtime call failed. See the audit trail for details." },
      { status: 502 },
    );
  }
}
