"use client";

import { useCallback, useEffect, useState } from "react";

type AuditEvent = { ts: string; kind: string; actor: string; detail: unknown };

function describe(detail: unknown): string {
  if (detail === null || detail === undefined) return "—";
  if (typeof detail === "string") return detail;
  try {
    return JSON.stringify(detail);
  } catch {
    return String(detail);
  }
}

export default function AuditPage() {
  const [events, setEvents] = useState<AuditEvent[]>([]);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const res = await fetch("/api/audit?limit=200", { cache: "no-store" });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      setEvents(data.events ?? []);
      setError(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to load audit log");
    }
  }, []);

  useEffect(() => {
    load();
    const t = setInterval(load, 3000); // live tail, refreshes every 3s
    return () => clearInterval(t);
  }, [load]);

  return (
    <div className="page-scroll h-full overflow-y-auto px-10 py-12">
      <div className="mx-auto max-w-4xl">
        <p className="text-accent text-xs tracking-widest uppercase">Audit</p>
        <h1 className="font-editorial mt-3 text-4xl">Audit trail</h1>
        <p className="text-soft mt-3 text-sm">
          Append-only log of every action taken through the OS. Live view
          refreshes every 3 seconds; the backing file is <code>data/audit.jsonl</code>.
        </p>

        {error && <p className="mt-4 text-red-700">{error}</p>}

        <table className="rule mt-6 w-full border-collapse text-left text-sm">
          <thead>
            <tr className="rule border-b">
              <th className="py-2 pr-4 font-medium">Time</th>
              <th className="py-2 pr-4 font-medium">Kind</th>
              <th className="py-2 pr-4 font-medium">Actor</th>
              <th className="py-2 font-medium">Detail</th>
            </tr>
          </thead>
          <tbody>
            {events.length === 0 && !error && (
              <tr>
                <td colSpan={4} className="text-soft py-6 text-center italic">
                  No events yet.
                </td>
              </tr>
            )}
            {events.map((e, i) => (
              <tr key={i} className="rule border-b align-top">
                <td className="text-soft py-2 pr-4 whitespace-nowrap">
                  {new Date(e.ts).toLocaleTimeString()}
                </td>
                <td className="text-accent py-2 pr-4 font-medium">{e.kind}</td>
                <td className="py-2 pr-4">{e.actor}</td>
                <td className="text-soft py-2 break-all">{describe(e.detail)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
