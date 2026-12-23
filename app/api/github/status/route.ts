import { NextResponse } from "next/server";
import { githubUser, GitHubNotConfiguredError, githubConfigured } from "@/lib/github";
import { logAudit } from "@/lib/audit";

export const dynamic = "force-dynamic";

export async function GET() {
  if (!githubConfigured()) {
    return NextResponse.json({ connected: false }, { status: 200 });
  }
  try {
    const user = await githubUser();
    await logAudit("github.status", "user", { login: user.login });
    return NextResponse.json({ connected: true, user });
  } catch (err) {
    if (err instanceof GitHubNotConfiguredError) {
      return NextResponse.json({ connected: false }, { status: 200 });
    }
    return NextResponse.json(
      { connected: false, error: err instanceof Error ? err.message : String(err) },
      { status: 502 },
    );
  }
}
