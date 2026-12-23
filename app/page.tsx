import Link from "next/link";
import { getAgentRoster } from "@/lib/agents";
import { githubConfigured, githubUser } from "@/lib/github";
import { listPlans } from "@/lib/business";
import { readAudit } from "@/lib/audit";

export const dynamic = "force-dynamic";

export default async function Overview() {
  const roster = getAgentRoster();
  const plans = await listPlans();
  const audit = await readAudit(5);

  let github: { connected: boolean; login?: string } = { connected: false };
  if (githubConfigured()) {
    try {
      const user = await githubUser();
      github = { connected: true, login: user.login };
    } catch {
      github = { connected: false };
    }
  }

  const cards = [
    {
      title: "Agent team",
      state: `${roster.length} agents on the roster`,
      detail: roster.map((a) => a.name).join(", "),
      href: "/agents",
      cta: "Open group chat",
    },
    {
      title: "GitHub",
      state: github.connected ? `Connected as ${github.login}` : "Not connected",
      detail: github.connected
        ? "Repositories, creation and browsing are live through the REST API."
        : "Add a GITHUB_TOKEN in Settings to connect your company repositories.",
      href: "/github",
      cta: github.connected ? "Browse repositories" : "Connect GitHub",
    },
    {
      title: "Business launch",
      state: plans.length
        ? `${plans.length} launch plan${plans.length > 1 ? "s" : ""}`
        : "No plans yet",
      detail: plans[0]?.idea
        ? `Latest: ${plans[0].idea.slice(0, 80)}`
        : "Describe an idea and the agents research it, propose domains, stack, hosting and a launch checklist.",
      href: "/business",
      cta: "Open launch workspace",
    },
    {
      title: "Audit trail",
      state: "Append-only, on the record",
      detail: audit[0]
        ? `Latest event: ${audit[0].kind} by ${audit[0].actor}`
        : "No events yet — every action from here on is recorded.",
      href: "/audit",
      cta: "View the trail",
    },
  ];

  return (
    <div className="page-scroll h-full overflow-y-auto px-10 py-12">
      <div className="mx-auto max-w-3xl">
        <p className="text-accent text-xs tracking-widest uppercase">Overview</p>
        <h1 className="font-editorial mt-3 text-4xl leading-tight">
          One panel to run the company.
        </h1>
        <p className="text-soft mt-4 max-w-xl leading-relaxed">
          Your agents work in group chat, operate GitHub, research business
          ideas and produce launch plans — and every action they take is
          written to an append-only audit log.
        </p>

        <div className="mt-10 grid gap-5 sm:grid-cols-2">
          {cards.map((c) => (
            <Link
              key={c.title}
              href={c.href}
              className="rule group rounded-xl border p-5 transition-colors hover:bg-[#f3f1ea]"
            >
              <div className="flex items-baseline justify-between">
                <h2 className="font-editorial text-xl">{c.title}</h2>
                <span className="text-accent text-xs opacity-0 transition-opacity group-hover:opacity-100">
                  {c.cta} →
                </span>
              </div>
              <p className="mt-2 text-sm font-medium">{c.state}</p>
              <p className="text-soft mt-1 text-sm leading-relaxed">{c.detail}</p>
            </Link>
          ))}
        </div>

        <section className="rule mt-12 border-t pt-8">
          <h2 className="font-editorial text-2xl">Latest audit events</h2>
          <ul className="mt-4 space-y-2 text-sm">
            {audit.length === 0 && (
              <li className="text-soft italic">No events yet.</li>
            )}
            {audit.map((e) => (
              <li key={e.ts + e.kind} className="flex gap-3">
                <span className="text-soft w-20 shrink-0">
                  {new Date(e.ts).toLocaleTimeString()}
                </span>
                <span className="text-accent w-44 shrink-0 truncate">{e.kind}</span>
                <span className="text-soft truncate">by {e.actor}</span>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </div>
  );
}
