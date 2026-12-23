/**
 * GitHub operations through the GitHub REST API.
 *
 * Authentication uses a single server-side token (GITHUB_TOKEN env var).
 * The token never reaches the browser: every request is made by these
 * server-side helpers. When no token is configured, every helper throws
 * GitHubNotConfiguredError and the API routes answer 503 — no fake data.
 */

const API = "https://api.github.com";

export class GitHubNotConfiguredError extends Error {
  constructor() {
    super(
      "GitHub is not connected. Create a personal access token (repo scope) and set GITHUB_TOKEN in the server environment, then restart.",
    );
    this.name = "GitHubNotConfiguredError";
  }
}

export function githubConfigured(): boolean {
  return Boolean(process.env.GITHUB_TOKEN);
}

function authHeaders(): HeadersInit {
  const token = process.env.GITHUB_TOKEN;
  if (!token) throw new GitHubNotConfiguredError();
  return {
    authorization: `Bearer ${token}`,
    accept: "application/vnd.github+json",
    "x-github-api-version": "2022-11-28",
    "user-agent": "OpenComOS",
  };
}

async function ghFetch<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${API}${path}`, {
    ...init,
    headers: { ...authHeaders(), ...(init?.headers ?? {}) },
    signal: AbortSignal.timeout(30_000),
    cache: "no-store",
  });
  if (!res.ok) {
    const body = await res.text().catch(() => "");
    throw new Error(`GitHub API ${res.status} ${res.statusText}: ${body.slice(0, 300)}`);
  }
  return (await res.json()) as T;
}

export type GitHubUser = { login: string; name: string | null };

export async function githubUser(): Promise<GitHubUser> {
  return ghFetch<GitHubUser>("/user");
}

export type RepoSummary = {
  name: string;
  full_name: string;
  private: boolean;
  description: string | null;
  default_branch: string;
  updated_at: string;
  html_url: string;
};

export async function listRepos(): Promise<RepoSummary[]> {
  return ghFetch<RepoSummary[]>("/user/repos?per_page=50&sort=updated&affiliation=owner,collaborator,organization_member");
}

export async function createRepo(input: {
  name: string;
  description?: string;
  isPrivate?: boolean;
}): Promise<RepoSummary> {
  return ghFetch<RepoSummary>("/user/repos", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      name: input.name,
      description: input.description || undefined,
      private: input.isPrivate ?? true,
      auto_init: true,
    }),
  });
}

export type TreeEntry = { path: string; type: "blob" | "tree"; size?: number };

export async function repoTree(fullName: string, branch?: string): Promise<{ branch: string; entries: TreeEntry[] }> {
  let ref = branch;
  if (!ref) {
    const repo = await ghFetch<{ default_branch: string }>(`/repos/${fullName}`);
    ref = repo.default_branch;
  }
  const data = await ghFetch<{ tree: { path: string; type: string; size?: number }[] }>(
    `/repos/${fullName}/git/trees/${encodeURIComponent(ref)}?recursive=1`,
  );
  return {
    branch: ref,
    entries: data.tree
      .filter((e) => e.type === "blob" || e.type === "tree")
      .slice(0, 500)
      .map((e) => ({ path: e.path, type: e.type as "blob" | "tree", size: e.size })),
  };
}
