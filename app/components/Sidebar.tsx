"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";

type Runtime = { status: "connected" | "disconnected"; tools: { name: string }[] };

const NAV = [
  { href: "/", label: "Overview", hint: "Company at a glance" },
  { href: "/agents", label: "Agents", hint: "Group chat with your team" },
  { href: "/github", label: "GitHub", hint: "Connect repositories" },
  { href: "/business", label: "Business", hint: "Research and launch plans" },
  { href: "/audit", label: "Audit", hint: "Every action on record" },
  { href: "/settings", label: "Settings", hint: "Runtime configuration" },
];

export function Sidebar() {
  const pathname = usePathname();
  const [runtime, setRuntime] = useState<Runtime | null>(null);

  useEffect(() => {
    fetch("/api/agents")
      .then((r) => r.json())
      .then((d) => setRuntime(d.runtime ?? null))
      .catch(() => {});
  }, []);

  const connected = runtime?.status === "connected";

  return (
    <aside className="rule flex h-dvh w-64 shrink-0 flex-col justify-between border-r bg-[#f3f1ea] px-5 py-6">
      <div>
        <Link href="/" className="block">
          <p className="font-editorial text-2xl leading-none">OpenComOS</p>
          <p className="text-soft mt-2 text-xs tracking-wide uppercase">
            Personal Company OS
          </p>
        </Link>

        <nav className="mt-10 space-y-1">
          {NAV.map((item) => {
            const active =
              item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`block rounded-md border-l-2 px-3 py-2 transition-colors ${
                  active
                    ? "border-[var(--accent)] bg-[var(--paper)] text-[var(--ink)]"
                    : "rule border-transparent hover:bg-[var(--paper)]/70"
                }`}
              >
                <span className="block text-sm font-medium">{item.label}</span>
                <span className="text-soft block text-xs">{item.hint}</span>
              </Link>
            );
          })}
        </nav>
      </div>

      <div className="space-y-3">
        <div className="rule rounded-md border px-3 py-2 text-xs">
          <span className="flex items-center gap-2">
            <span
              className={`inline-block h-2 w-2 rounded-full ${
                connected ? "bg-emerald-600" : "bg-amber-600"
              }`}
            />
            {connected
              ? `Runtime live · ${runtime?.tools.length ?? 0} tools`
              : "Runtime offline"}
          </span>
        </div>
        <p className="text-soft text-[11px] leading-relaxed">
          v0.2 · OpenBot engine, no mocks
        </p>
      </div>
    </aside>
  );
}
