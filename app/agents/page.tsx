"use client";

import { useEffect, useRef, useState } from "react";

type Agent = { name: string; role: string };
type Runtime = { status: "connected" | "disconnected"; tools: { name: string }[] };
type Msg = { role: "user" | "assistant" | "error"; content: string; ts: number };

const SUGGESTIONS = [
  "Summarize what needs my attention today.",
  "Draft a plan for our next product release.",
  "What should we automate in the company first?",
];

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
  }, [messages, sending]);

  async function send(text?: string) {
    const value = (text ?? input).trim();
    if (!value || sending) return;
    setInput("");
    setSending(true);
    setMessages((m) => [...m, { role: "user", content: value, ts: Date.now() }]);
    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ message: value }),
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

  const connected = runtime?.status === "connected";

  return (
    <div className="flex h-full min-h-0 flex-col px-10 py-8">
      <header className="shrink-0">
        <p className="text-accent text-xs tracking-widest uppercase">Agents</p>
        <h1 className="font-editorial mt-2 text-3xl">Group chat</h1>
        <p className={`mt-1 text-sm ${connected ? "text-emerald-700" : "text-amber-700"}`}>
          {connected
            ? `Runtime connected · ${runtime?.tools.length ?? 0} tools discovered`
            : "Runtime offline — configure OPENBOT_* in Settings"}
        </p>
        <div className="mt-3 flex flex-wrap gap-2">
          {roster.map((a) => (
            <span key={a.name} className="rule text-soft rounded-full border px-3 py-1 text-xs">
              {a.name} — {a.role}
            </span>
          ))}
        </div>
      </header>

      <div className="rule mt-5 min-h-0 flex-1 space-y-4 overflow-y-auto rounded-xl border bg-white/40 p-5">
        {messages.length === 0 && (
          <div className="text-soft">
            <p className="text-sm leading-relaxed">
              Send the first message. The whole roster answers as a coordinated
              team, and every request and reply is recorded in the audit trail.
            </p>
            <div className="mt-4 flex flex-wrap gap-2">
              {SUGGESTIONS.map((s) => (
                <button
                  key={s}
                  onClick={() => send(s)}
                  className="rule rounded-full border px-3 py-1.5 text-xs transition-colors hover:bg-[#f3f1ea]"
                >
                  {s}
                </button>
              ))}
            </div>
          </div>
        )}
        {messages.map((m, i) => (
          <div key={i} className={m.role === "user" ? "text-right" : "text-left"}>
            <p className="text-soft text-[11px] uppercase tracking-wide">
              {m.role === "user" ? "You" : m.role === "assistant" ? "Agent team" : "System"}
            </p>
            <p
              className={`font-editorial mt-1 inline-block max-w-[85%] whitespace-pre-wrap text-left text-[15px] leading-relaxed ${
                m.role === "error" ? "text-red-700" : ""
              }`}
            >
              {m.content}
            </p>
          </div>
        ))}
        {sending && (
          <p className="text-soft text-sm italic">The team is working…</p>
        )}
        <div ref={endRef} />
      </div>

      <div className="rule mt-4 flex shrink-0 gap-2 border-t pt-4">
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && send()}
          placeholder="Message the agent team…"
          className="rule flex-1 rounded-lg border px-4 py-2.5 outline-none focus:ring-2 focus:ring-amber-900/30"
          disabled={sending}
        />
        <button
          onClick={() => send()}
          disabled={sending || !input.trim()}
          className="rounded-lg bg-stone-900 px-6 py-2.5 text-stone-50 disabled:opacity-40"
        >
          Send
        </button>
      </div>
    </div>
  );
}
