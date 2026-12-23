import Link from "next/link";
import { notFound } from "next/navigation";
import { getPlan } from "@/lib/business";

export const dynamic = "force-dynamic";

export default async function PlanDetail({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const plan = await getPlan(id);
  if (!plan) notFound();

  return (
    <div className="page-scroll h-full overflow-y-auto px-10 py-12">
      <div className="mx-auto max-w-3xl">
        <Link href="/business" className="text-accent text-sm underline underline-offset-4">
          ← Back to launch workspace
        </Link>
        <p className="text-accent mt-6 text-xs tracking-widest uppercase">
          Launch plan · {new Date(plan.created).toLocaleString()}
        </p>
        <h1 className="font-editorial mt-3 text-3xl leading-snug">{plan.idea}</h1>
        <p className="rule mt-4 border-l-2 pl-4 leading-relaxed">{plan.verdict}</p>

        <section className="mt-10">
          <h2 className="font-editorial text-2xl">Research</h2>
          <ul className="mt-3 list-disc space-y-2 pl-6 text-sm leading-relaxed">
            {plan.research.map((r, i) => (
              <li key={i}>{r}</li>
            ))}
          </ul>
        </section>

        <section className="mt-10">
          <h2 className="font-editorial text-2xl">Website</h2>
          <div className="rule mt-3 rounded-xl border p-5 text-sm">
            <p className="font-medium">Domain suggestions</p>
            <ul className="text-soft mt-1 space-y-1">
              {plan.website.domain_suggestions.map((d, i) => (
                <li key={i}>{d}</li>
              ))}
            </ul>
            <p className="mt-4 font-medium">Stack</p>
            <ul className="text-soft mt-1 space-y-1">
              {plan.website.stack.map((s, i) => (
                <li key={i}>{s}</li>
              ))}
            </ul>
            <p className="mt-4 font-medium">Hosting</p>
            <p className="text-soft mt-1">{plan.website.hosting}</p>
          </div>
        </section>

        <section className="mt-10">
          <h2 className="font-editorial text-2xl">Launch checklist</h2>
          <ol className="rule mt-3 list-decimal space-y-2 border-l-2 pl-6 text-sm leading-relaxed">
            {plan.launch_checklist.map((c, i) => (
              <li key={i}>{c}</li>
            ))}
          </ol>
        </section>

        <section className="mt-10">
          <h2 className="font-editorial text-2xl">Risks</h2>
          <ul className="mt-3 list-disc space-y-2 pl-6 text-sm leading-relaxed">
            {plan.risks.map((r, i) => (
              <li key={i}>{r}</li>
            ))}
          </ul>
        </section>

        {plan.phases.length > 0 && (
          <section className="mt-10 mb-16">
            <h2 className="font-editorial text-2xl">Phases</h2>
            <div className="mt-4 space-y-5">
              {plan.phases.map((ph, i) => (
                <div key={i} className="rule rounded-xl border p-5">
                  <h3 className="font-editorial text-lg">{ph.title}</h3>
                  <ul className="text-soft mt-2 list-disc space-y-1 pl-6 text-sm leading-relaxed">
                    {ph.steps.map((s, j) => (
                      <li key={j}>{s}</li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
