import { githubConfigured } from "@/lib/github";
import { listOpenBotTools, OpenBotNotConfiguredError } from "@/lib/openbot";

export const dynamic = "force-dynamic";

function Row({ label, set, detail }: { label: string; set: boolean; detail: string }) {
  return (
    <li className="rule flex items-start justify-between gap-6 border-b py-3">
      <div>
        <p className="text-sm font-medium">{label}</p>
        <p className="text-soft mt-1 text-sm leading-relaxed">{detail}</p>
      </div>
      <span
        className={`rule shrink-0 rounded-full border px-2.5 py-1 text-[11px] uppercase ${
          set ? "text-emerald-700" : "text-amber-700"
        }`}
      >
        {set ? "configured" : "missing"}
      </span>
    </li>
  );
}

export default async function SettingsPage() {
  const env = process.env;
  const rows: { label: string; set: boolean; detail: string }[] = [
    {
      label: "OPENBOT_MCP_URL",
      set: Boolean(env.OPENBOT_MCP_URL),
      detail: "MCP endpoint of the OpenBot runtime. Tool discovery and chat fallback.",
    },
    {
      label: "OPENBOT_CHAT_URL",
      set: Boolean(env.OPENBOT_CHAT_URL),
      detail: "OpenAI-compatible chat endpoint served by the runtime (preferred).",
    },
    {
      label: "OPENBOT_API_KEY",
      set: Boolean(env.OPENBOT_API_KEY),
      detail: "Bearer key for the runtime endpoints (optional).",
    },
    {
      label: "OPENCOMOS_MODEL",
      set: Boolean(env.OPENCOMOS_MODEL),
      detail: "Model / agent profile id the runtime should answer as.",
    },
    {
      label: "OPENCOMOS_AGENTS",
      set: Boolean(env.OPENCOMOS_AGENTS),
      detail: "JSON roster of agent names and roles.",
    },
    {
      label: "GITHUB_TOKEN",
      set: githubConfigured(),
      detail: "Fine-grained personal access token with repo scope. Connects the GitHub panel.",
    },
    {
      label: "OPENCOMOS_DATA_DIR",
      set: Boolean(env.OPENCOMOS_DATA_DIR),
      detail: "Where audit.jsonl and business plans are stored (volume-mounted in Docker).",
    },
  ];

  let tools: { name: string }[] = [];
  let runtimeOnline = false;
  try {
    tools = await listOpenBotTools();
    runtimeOnline = true;
  } catch {
    runtimeOnline = false;
  }

  return (
    <div className="page-scroll h-full overflow-y-auto px-10 py-12">
      <div className="mx-auto max-w-3xl">
        <p className="text-accent text-xs tracking-widest uppercase">Settings</p>
        <h1 className="font-editorial mt-3 text-4xl">Configuration</h1>
        <p className="text-soft mt-4 max-w-xl leading-relaxed">
          OpenComOS shows only what is really configured — nothing is mocked.
          Each capability below activates the moment its variable is set on the
          server, followed by a restart.
        </p>

        <ul className="mt-8">
          {rows.map((r) => (
            <Row key={r.label} {...r} />
          ))}
        </ul>

        <section className="rule mt-10 rounded-xl border p-5">
          <h2 className="font-editorial text-xl">Runtime</h2>
          <p className="text-soft mt-2 text-sm">
            {runtimeOnline
              ? `Connected — ${tools.length} tools: ${tools.map((t) => t.name).join(", ")}`
              : "Offline — set OPENBOT_MCP_URL or OPENBOT_CHAT_URL, then restart. Full Docker instructions live in README.md."}
          </p>
        </section>
      </div>
    </div>
  );
}
