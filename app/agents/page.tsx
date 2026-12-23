"use client";

import { useEffect, useRef, useState } from "react";

type Agent = { name: string; role: string };
type Runtime = { status: "connected" | "disconnected"; tools: { name: string }[] };
type Msg = { role: "user" | "assistant" | "error"; content: string; ts: number };

export default function AgentsPage() {
  const [roster, setRoster] = useState<Agent[]>([]);
  const [runtime, setRuntime] = useState<Runtime | null>(null);
  const [messages, setMessages] = useState<Msg[]>([]);
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    fetch("/api/agents")
      .then((r) => r.json())
      .then((d) => {
        setRoster(d.roster ?? []);
        setRuntime(d.runtime ?? null);
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  async function send() {
    const text = input.trim();
    if (!text || sending) return;
    setInput("");
    setSending(true);
    setMessages((m) => [...m, { role: "user", content: text, ts: Date.now() }]);
    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ message: text }),
      });
      const data = await res.json();
      if (!res.ok) {
        setMessages((m) => [
          ...m,
          { role: "error", content: data.error ?? `Request failed (${res.status})`, ts: Date.now() },
        ]);
      } else {
        setMessages((m) => [
          ...m,
          { role: "assistant", content: data.reply, ts: Date.now() },
        ]);
      }
    } catch {
      setMessages((m) => [
        ...m,
        { role: "error", content: "Network error contacting the OS.", ts: Date.now() },
      ]);
    } finally {
      setSending(false);
    }
  }

  const statusColor = runtime?.status === "connected" ? "text-emerald-700" : "text-amber-700";
  const statusLabel =
    runtime?.status === "connected"
      ? `Runtime connected · ${runtime.tools.length} tools`
      : "Runtime disconnected — configure OPENBOT_* in .env";

  return (
    <main className="mx-auto flex h-dvh max-w-3xl flex-col px-6 py-8">
      <header>
        <h1 className="font-editorial text-3xl">Agent group chat</h1>
        <p className={`mt-1 text-sm ${statusColor}`}>{statusLabel}</p>
      </header>

      <div className="mt-3 flex flex-wrap gap-2">
        {roster.map((a) => (
          <span key={a.name} className="rule text-soft rounded-full border px-3 py-1 text-xs">
            {a.name} — {a.role}
          </span>
        ))}
      </div>

      <div className="rule mt-4 flex-1 space-y-4 overflow-y-auto rounded-xl border p-4">
        {messages.length === 0 && (
          <p className="text-soft text-sm">
            Send the first message to your team. Every request and reply is
            recorded in the audit trail.
          </p>
        )}
        {messages.map((m, i) => (
          <div key={i} className={m.role === "user" ? "text-right" : "text-left"}>
            <p className="text-soft text-xs uppercase tracking-wide">
              {m.role === "user" ? "You" : m.role === "assistant" ? "Agent team" : "System"}
            </p>
            <p
              className={`font-editorial mt-1 inline-block max-w-[85%] whitespace-pre-wrap text-left leading-relaxed ${
                m.role === "error" ? "text-red-700" : ""
              }`}
            >
              {m.content}
            </p>
          </div>
        ))}
        {sending && <p className="text-soft text-sm italic">The team is working…</p>}
        <div ref={endRef} />
      </div>

      <div className="rule mt-4 flex gap-2 border-t pt-4">
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && send()}
          placeholder="Message the agent team…"
          className="rule flex-1 rounded-lg border px-4 py-2 outline-none focus:ring-2 focus:ring-amber-900/30"
          disabled={sending}
        />
        <button
          onClick={send}
          disabled={sending || !input.trim()}
          className="rounded-lg bg-stone-900 px-5 py-2 text-stone-50 disabled:opacity-40"
        >
          Send
        </button>
      </div>
    </main>
  );
}
