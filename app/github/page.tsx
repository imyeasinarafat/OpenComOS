"use client";

import { useCallback, useEffect, useState } from "react";

type Status = { connected: boolean; user?: { login: string; name: string | null }; error?: string };
type Repo = {
  name: string;
  full_name: string;
  private: boolean;
  description: string | null;
  updated_at: string;
};
type TreeEntry = { path: string; type: "blob" | "tree"; size?: number };

export default function GitHubPage() {
  const [status, setStatus] = useState<Status | null>(null);
  const [repos, setRepos] = useState<Repo[]>([]);
  const [reposError, setReposError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState<Repo | null>(null);
  const [tree, setTree] = useState<{ branch: string; entries: TreeEntry[] } | null>(null);
  const [treeLoading, setTreeLoading] = useState(false);
  const [newName, setNewName] = useState("");
  const [newDesc, setNewDesc] = useState("");
  const [creating, setCreating] = useState(false);
  const [createMsg, setCreateMsg] = useState<string | null>(null);

  const loadRepos = useCallback(async () => {
    setReposError(null);
    try {
      const res = await fetch("/api/github/repos", { cache: "no-store" });
      const data = await res.json();
      if (!res.ok) setReposError(data.error ?? `HTTP ${res.status}`);
      else setRepos(data.repos ?? []);
    } catch {
      setReposError("Network error.");
    }
  }, []);

  useEffect(() => {
    fetch("/api/github/status", { cache: "no-store" })
      .then((r) => r.json())
      .then(setStatus)
      .catch(() => setStatus({ connected: false, error: "Network error." }))
      .finally(() => setLoading(false));
  }, []);

  async function openRepo(repo: Repo) {
    setSelected(repo);
    setTree(null);
    setTreeLoading(true);
    try {
      const res = await fetch(
        `/api/github/tree?repo=${encodeURIComponent(repo.full_name)}`,
        { cache: "no-store" },
      );
      const data = await res.json();
      if (!res.ok) setTree({ branch: "?", entries: [] });
      else setTree({ branch: data.branch, entries: data.entries ?? [] });
    } finally {
      setTreeLoading(false);
    }
  }

  async function createRepo() {
    if (!newName.trim() || creating) return;
    setCreating(true);
    setCreateMsg(null);
    try {
      const res = await fetch("/api/github/repos", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ name: newName.trim(), description: newDesc.trim() }),
      });
      const data = await res.json();
      if (!res.ok) setCreateMsg(data.error ?? `Failed (${res.status})`);
      else {
        setCreateMsg(`Created ${data.repo.full_name}.`);
        setNewName("");
        setNewDesc("");
        await loadRepos();
      }
    } finally {
      setCreating(false);
    }
  }

  if (loading) {
    return (
      <div className="page-scroll h-full overflow-y-auto px-10 py-12">
        <p className="text-soft">Checking GitHub connection…</p>
      </div>
    );
  }

  if (!status?.connected) {
    return (
      <div className="page-scroll h-full overflow-y-auto px-10 py-12">
        <div className="mx-auto max-w-2xl">
          <p className="text-accent text-xs tracking-widest uppercase">GitHub</p>
          <h1 className="font-editorial mt-3 text-4xl">Not connected</h1>
          <p className="text-soft mt-4 leading-relaxed">
            OpenComOS talks to GitHub through the REST API with a single
            server-side token. Nothing is faked here — connect a token and the
            panel below goes live.
          </p>
          <ol className="rule mt-6 list-decimal space-y-3 border-l-2 pl-6 text-sm leading-relaxed">
            <li>
              On GitHub: <em>Settings → Developer settings → Personal access
              tokens → Fine-grained</em>. Create a token with{" "}
              <strong>repo</strong> access to the repositories you want the
              agents to operate.
            </li>
            <li>
              On the server, set <code className="text-accent">GITHUB_TOKEN</code>{" "}
              in the environment (or <code>.env</code>) and restart the app.
            </li>
            <li>Reload this page — repositories, creation and browsing activate.</li>
          </ol>
          {status.error && (
            <p className="mt-4 text-sm text-red-700">Last error: {status.error}</p>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="page-scroll h-full overflow-y-auto px-10 py-12">
      <div className="mx-auto max-w-4xl">
        <p className="text-accent text-xs tracking-widest uppercase">GitHub</p>
        <h1 className="font-editorial mt-3 text-4xl">
          Connected as {status.user?.login ?? "…"}
        </h1>

        <section className="rule mt-8 rounded-xl border p-5">
          <h2 className="font-editorial text-xl">Create a repository</h2>
          <div className="mt-4 flex flex-col gap-3 sm:flex-row">
            <input
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder="repo-name"
              className="rule flex-1 rounded-lg border px-4 py-2 text-sm outline-none focus:ring-2 focus:ring-amber-900/30"
            />
            <input
              value={newDesc}
              onChange={(e) => setNewDesc(e.target.value)}
              placeholder="Description (optional)"
              className="rule flex-1 rounded-lg border px-4 py-2 text-sm outline-none focus:ring-2 focus:ring-amber-900/30"
            />
            <button
              onClick={createRepo}
              disabled={creating || !newName.trim()}
              className="rounded-lg bg-stone-900 px-5 py-2 text-sm text-stone-50 disabled:opacity-40"
            >
              {creating ? "Creating…" : "Create"}
            </button>
          </div>
          {createMsg && <p className="mt-3 text-sm">{createMsg}</p>}
        </section>

        <section className="mt-8">
          <div className="flex items-baseline justify-between">
            <h2 className="font-editorial text-xl">Your repositories</h2>
            <button onClick={loadRepos} className="text-soft text-xs underline underline-offset-4">
              Refresh
            </button>
          </div>
          {reposError && <p className="mt-3 text-sm text-red-700">{reposError}</p>}
          <ul className="mt-4 divide-y">
            {repos.map((r) => (
              <li key={r.full_name} className="rule flex items-center justify-between gap-4 border-b py-3">
                <div className="min-w-0">
                  <p className="flex items-center gap-2 text-sm font-medium">
                    {r.name}
                    <span className="text-soft rule rounded border px-1.5 py-0.5 text-[10px] uppercase">
                      {r.private ? "private" : "public"}
                    </span>
                  </p>
                  {r.description && (
                    <p className="text-soft truncate text-xs">{r.description}</p>
                  )}
                </div>
                <button
                  onClick={() => openRepo(r)}
                  className="text-accent shrink-0 text-xs underline underline-offset-4"
                >
                  Browse files
                </button>
              </li>
            ))}
            {repos.length === 0 && !reposError && (
              <li className="text-soft py-4 text-sm italic">No repositories found.</li>
            )}
          </ul>
        </section>

        {selected && (
          <section className="rule mt-8 rounded-xl border p-5">
            <h2 className="font-editorial text-xl">
              {selected.full_name}
              <span className="text-soft ml-2 text-sm">branch {tree?.branch}</span>
            </h2>
            {treeLoading && <p className="text-soft mt-3 text-sm italic">Loading tree…</p>}
            {tree && (
              <ul className="mt-4 max-h-80 space-y-1 overflow-y-auto text-sm">
                {tree.entries
                  .filter((e) => e.type === "blob")
                  .slice(0, 200)
                  .map((e) => (
                    <li key={e.path} className="text-soft flex justify-between gap-4">
                      <span className="truncate">{e.path}</span>
                      <span className="shrink-0 text-xs">
                        {e.size !== undefined ? `${e.size} B` : ""}
                      </span>
                    </li>
                  ))}
              </ul>
            )}
          </section>
        )}
      </div>
    </div>
  );
}
