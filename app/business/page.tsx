"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";

type PlanSummary = { id: string; idea: string; created: string; verdict: string };

export default function BusinessPage() {
  const [plans, setPlans] = useState<PlanSummary[]>([]);
  const [idea, setIdea] = useState("");
  const [working, setWorking] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<string | null>(null);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const load = useCallback(async () => {
    try {
      const res = await fetch("/api/business", { cache: "no-store" });
      const data = await res.json();
      setPlans(data.plans ?? []);
    } catch {
      /* keep previous list */
    }
  }, []);

  useEffect(() => {
    load();
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [load]);

  async function submit() {
    if (idea.trim().length < 10 || working) return;
    setWorking(true);
    setError(null);
    setDone(null);
    // poll the plan list while the agents work so new plans appear
    timerRef.current = setInterval(load, 5000);
    try {
      const res = await fetch("/api/business", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ idea: idea.trim() }),
      });
      const data = await res.json();
      if (!res.ok) setError(data.error ?? `Failed (${res.status})`);
      else {
        setDone(`Plan ready: ${data.plan.id}`);
        setIdea("");
        await load();
      }
    } catch {
      setError("Network error.");
    } finally {
      if (timerRef.current) clearInterval(timerRef.current);
      setWorking(false);
    }
  }

  return (
    <div className="page-scroll h-full overflow-y-auto px-10 py-12">
      <div className="mx-auto max-w-3xl">
        <p className="text-accent text-xs tracking-widest uppercase">Business</p>
        <h1 className="font-editorial mt-3 text-4xl">Launch workspace</h1>
        <p className="text-soft mt-4 max-w-xl leading-relaxed">
          Describe the business you want to start. The agent team researches
          the idea, proposes domains, a stack and hosting, and produces an
          ordered launch checklist with honest risks — then files it here for
          you to execute.
        </p>

        <section className="rule mt-8 rounded-xl border p-5">
          <label className="text-sm font-medium" htmlFor="idea">
            Your idea
          </label>
          <textarea
            id="idea"
            value={idea}
            onChange={(e) => setIdea(e.target.value)}
            rows={4}
            placeholder="e.g. A subscription service that delivers single-origin coffee from local roasters to home offices."
            className="rule mt-2 w-full rounded-lg border px-4 py-3 text-sm leading-relaxed outline-none focus:ring-2 focus:ring-amber-900/30"
          />
          <div className="mt-3 flex items-center gap-4">
            <button
              onClick={submit}
              disabled={working || idea.trim().length < 10}
              className="rounded-lg bg-stone-900 px-6 py-2.5 text-sm text-stone-50 disabled:opacity-40"
            >
              {working ? "Agents are working…" : "Research and plan"}
            </button>
            {working && (
              <p className="text-soft text-sm italic">
                Research, domains, stack, checklist — this takes a minute.
              </p>
            )}
          </div>
          {error && <p className="mt-3 text-sm text-red-700">{error}</p>}
          {done && <p className="mt-3 text-sm text-emerald-700">{done}</p>}
        </section>

        <section className="mt-10">
          <h2 className="font-editorial text-2xl">Filed plans</h2>
          <ul className="mt-4 space-y-3">
            {plans.map((p) => (
              <li key={p.id} className="rule rounded-xl border p-4">
                <Link href={`/business/${p.id}`} className="block">
                  <p className="font-editorial text-lg leading-snug">{p.idea}</p>
                  <p className="text-soft mt-1 text-sm">{p.verdict}</p>
                  <p className="text-soft mt-2 text-xs">
                    {new Date(p.created).toLocaleString()}
                  </p>
                </Link>
              </li>
            ))}
            {plans.length === 0 && (
              <li className="text-soft italic">No plans yet — start with the form above.</li>
            )}
          </ul>
        </section>
      </div>
    </div>
  );
}
