import { NextResponse } from "next/server";
import { GitHubNotConfiguredError, githubConfigured, repoTree } from "@/lib/github";
import { logAudit } from "@/lib/audit";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  if (!githubConfigured()) {
    return NextResponse.json(
      { error: "GitHub is not connected. Set GITHUB_TOKEN and restart." },
      { status: 503 },
    );
  }
  const { searchParams } = new URL(req.url);
  const repo = searchParams.get("repo") ?? "";
  const branch = searchParams.get("branch") ?? undefined;
  if (!/^[A-Za-z0-9._-]+\/[A-Za-z0-9._-]+$/.test(repo)) {
    return NextResponse.json(
      { error: "`repo` must look like owner/name." },
      { status: 400 },
    );
  }
  try {
    const tree = await repoTree(repo, branch);
    await logAudit("github.browse_tree", "user", { repo, branch: tree.branch });
    return NextResponse.json(tree);
  } catch (err) {
    if (err instanceof GitHubNotConfiguredError) {
      return NextResponse.json({ error: err.message }, { status: 503 });
    }
    const message = err instanceof Error ? err.message : String(err);
    await logAudit("github.error", "system", { reason: message });
    return NextResponse.json({ error: message }, { status: 502 });
  }
}
