import { getAgentRoster } from "@/lib/agents";
import Link from "next/link";

const capabilities = [
  {
    title: "Agent team, running live",
    body: "Your roster executes through the OpenBot runtime in its own container. Provider credentials stay inside the runtime; the OS only brokers messages and records what happened.",
    href: "/agents",
    cta: "Open group chat",
  },
  {
    title: "Everything is on the record",
    body: "Every request, reply, and error lands in an append-only audit log. The trace viewer shows the newest events first — nothing is silently dropped.",
    href: "/audit",
    cta: "Open audit trail",
  },
  {
    title: "One runtime, zero duplicated engines",
    body: "OpenBot is vendored unchanged as a git submodule and runs beside this app in Docker. This repository contains no mock agent, no fake response, no stubbed provider.",
    href: "https://github.com/openbot-hub/openbot",
    cta: "About the engine",
  },
];

export default function Dashboard() {
  const roster = getAgentRoster();

  return (
    <main className="mx-auto max-w-4xl px-6 py-16">
      <p className="text-accent text-sm tracking-widest uppercase">Personal Company OS</p>
      <h1 className="font-editorial mt-3 text-5xl leading-tight font-medium">
        Run the company.
        <br />
        <em className="text-soft">Read every move.</em>
      </h1>
      <p className="text-soft mt-6 max-w-2xl text-lg leading-relaxed">
        OpenComOS is a calm, editorial workspace for a team of AI agents that
        operate your company — delegating work, talking to each other in group
        chat, and leaving an auditable trail of every action they take.
      </p>

      <section className="rule mt-12 border-t pt-8">
        <h2 className="font-editorial text-2xl">Your agent roster</h2>
        <ul className="mt-5 grid gap-4 sm:grid-cols-3">
          {roster.map((agent) => (
            <li key={agent.name} className="rule rounded-lg border p-4">
              <p className="font-editorial text-lg">{agent.name}</p>
              <p className="text-soft mt-1 text-sm">{agent.role}</p>
            </li>
          ))}
        </ul>
        <p className="text-soft mt-3 text-xs">
          Edit via <code>OPENCOMOS_AGENTS</code> in <code>.env</code>.
        </p>
      </section>

      <section className="rule mt-12 border-t pt-8">
        <h2 className="font-editorial text-2xl">What the OS does</h2>
        <div className="mt-6 grid gap-6">
          {capabilities.map((c) => (
            <article key={c.title} className="rule rounded-xl border p-6">
              <h3 className="font-editorial text-xl">{c.title}</h3>
              <p className="text-soft mt-2 leading-relaxed">{c.body}</p>
              <Link
                href={c.href}
                className="text-accent mt-4 inline-block text-sm underline underline-offset-4"
              >
                {c.cta} →
              </Link>
            </article>
          ))}
        </div>
      </section>

      <footer className="text-soft rule mt-14 border-t pt-6 text-sm">
        Powered by the OpenBot runtime · Apache-2.0 (this app) · PolyForm
        Noncommercial (engine)
      </footer>
    </main>
  );
}
