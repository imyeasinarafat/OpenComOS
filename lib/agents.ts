export type AgentDef = {
  name: string;
  role: string;
};

const DEFAULT_ROSTER: AgentDef[] = [
  { name: "Operations", role: "Runs daily company operations" },
  { name: "Research", role: "Market and competitor research" },
  { name: "Engineering", role: "Code, builds and pull requests" },
];

/**
 * The roster is configuration, not code: operators define their team in
 * OPENCOMOS_AGENTS (JSON array). The OpenBot runtime decides how each agent
 * profile is backed — this app never fabricates agent replies itself.
 */
export function getAgentRoster(): AgentDef[] {
  const raw = process.env.OPENCOMOS_AGENTS;
  if (!raw) return DEFAULT_ROSTER;
  try {
    const parsed: unknown = JSON.parse(raw);
    if (
      Array.isArray(parsed) &&
      parsed.every(
        (a): a is AgentDef =>
          typeof a === "object" &&
          a !== null &&
          typeof (a as AgentDef).name === "string" &&
          typeof (a as AgentDef).role === "string",
      )
    ) {
      return parsed;
    }
  } catch {
    // fall through to default on malformed config
  }
  return DEFAULT_ROSTER;
}
