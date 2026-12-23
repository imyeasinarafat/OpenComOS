import { NextResponse } from "next/server";
import { createRepo, GitHubNotConfiguredError, githubConfigured, listRepos } from "@/lib/github";
import { logAudit } from "@/lib/audit";

export const dynamic = "force-dynamic";

export async function GET() {
  if (!githubConfigured()) {
    return NextResponse.json(
      { error: "GitHub is not connected. Set GITHUB_TOKEN and restart." },
      { status: 503 },
    );
  }
  try {
    const repos = await listRepos();
    await logAudit("github.list_repos", "user", { count: repos.length });
    return NextResponse.json({ repos });
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    await logAudit("github.error", "system", { reason: message });
    return NextResponse.json({ error: message }, { status: 502 });
  }
}

export async function POST(req: Request) {
  if (!githubConfigured()) {
    return NextResponse.json(
      { error: "GitHub is not connected. Set GITHUB_TOKEN and restart." },
      { status: 503 },
    );
  }
  let body: { name?: unknown; description?: unknown; private?: unknown };
  try {
    body = (await req.json()) as typeof body;
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }
  const name = typeof body.name === "string" ? body.name.trim() : "";
  if (!/^[A-Za-z0-9._-]{1,100}$/.test(name)) {
    return NextResponse.json(
      { error: "`name` must be 1-100 chars of letters, digits, dots, dashes or underscores." },
      { status: 400 },
    );
  }
  try {
    const repo = await createRepo({
      name,
      description: typeof body.description === "string" ? body.description : undefined,
      isPrivate: body.private !== false,
    });
    await logAudit("github.create_repo", "user", { full_name: repo.full_name });
    return NextResponse.json({ repo }, { status: 201 });
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    await logAudit("github.error", "system", { reason: message });
    return NextResponse.json({ error: message }, { status: 502 });
  }
}
