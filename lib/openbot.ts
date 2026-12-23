export class OpenBotNotConfiguredError extends Error {
  constructor() {
    super(
      "OpenBot runtime is not configured. Set OPENBOT_MCP_URL (or OPENBOT_CHAT_URL) in .env. See docs/ARCHITECTURE.md and README.md.",
    );
    this.name = "OpenBotNotConfiguredError";
  }
}

function authHeaders(): Record<string, string> {
  const key = process.env.OPENBOT_API_KEY;
  return key ? { Authorization: `Bearer ${key}` } : {};
}

let nextId = 1;

/** Low-level MCP JSON-RPC 2.0 call over HTTP POST. */
async function mcpRequest<T>(method: string, params: Record<string, unknown>): Promise<T> {
  const url = process.env.OPENBOT_MCP_URL;
  if (!url) throw new OpenBotNotConfiguredError();

  const res = await fetch(url, {
    method: "POST",
    headers: { "content-type": "application/json", ...authHeaders() },
    body: JSON.stringify({
      jsonrpc: "2.0",
      id: nextId++,
      method,
      params,
    }),
    signal: AbortSignal.timeout(60_000),
  });

  if (!res.ok) {
    throw new Error(`OpenBot MCP responded ${res.status} ${res.statusText}`);
  }

  const json = (await res.json()) as {
    result?: T;
    error?: { code: number; message: string };
  };

  if (json.error) {
    throw new Error(`OpenBot MCP error ${json.error.code}: ${json.error.message}`);
  }
  return json.result as T;
}

export type McpTool = { name: string; description?: string };

/** Discover tools exposed by the OpenBot runtime (used for the status badge). */
export async function listOpenBotTools(): Promise<McpTool[]> {
  const result = await mcpRequest<{ tools?: McpTool[] }>("tools/list", {});
  return result.tools ?? [];
}

export async function callOpenBotTool(name: string, args: Record<string, unknown>) {
  return mcpRequest<unknown>("tools/call", { name, arguments: args });
}

/**
 * Raw OpenAI-compatible completion through the runtime, for callers that
 * need structured output (e.g. business plan generation). Throws
 * OpenBotNotConfiguredError when no runtime is configured.
 */
export async function openBotComplete(
  messages: { role: string; content: string }[],
): Promise<string> {
  const chatUrl = process.env.OPENBOT_CHAT_URL;
  if (!chatUrl && !process.env.OPENBOT_MCP_URL) throw new OpenBotNotConfiguredError();

  if (chatUrl) {
    const res = await fetch(chatUrl, {
      method: "POST",
      headers: { "content-type": "application/json", ...authHeaders() },
      body: JSON.stringify({
        model: process.env.OPENCOMOS_MODEL ?? "default",
        messages,
      }),
      signal: AbortSignal.timeout(120_000),
    });
    if (!res.ok) {
      throw new Error(`OpenBot chat endpoint responded ${res.status} ${res.statusText}`);
    }
    const json = (await res.json()) as {
      choices?: { message?: { content?: string } }[];
    };
    const content = json.choices?.[0]?.message?.content;
    if (!content) throw new Error("OpenBot chat endpoint returned no content");
    return content;
  }

  // MCP fallback: concatenate into a single chat tool call.
  const result = await callOpenBotTool("chat", {
    message: messages.map((m) => `${m.role}: ${m.content}`).join("\n\n"),
  });
  return typeof result === "string" ? result : JSON.stringify(result);
}

/**
 * Group chat: send one user message to the whole roster via an
 * OpenAI-compatible endpoint served by the OpenBot runtime.
 */
export async function openBotGroupChat(
  message: string,
  roster: { name: string; role: string }[],
): Promise<string> {
  const chatUrl = process.env.OPENBOT_CHAT_URL;
  if (chatUrl) {
    const systemPrompt =
      `You are the agent team of a personal Company OS. Team members: ` +
      roster.map((a) => `${a.name} (${a.role})`).join("; ") +
      `. Answer as the team, coordinating the work between members when useful.`;

    const res = await fetch(chatUrl, {
      method: "POST",
      headers: { "content-type": "application/json", ...authHeaders() },
      body: JSON.stringify({
        model: process.env.OPENCOMOS_MODEL ?? "default",
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: message },
        ],
      }),
      signal: AbortSignal.timeout(120_000),
    });

    if (!res.ok) {
      throw new Error(`OpenBot chat endpoint responded ${res.status} ${res.statusText}`);
    }

    const json = (await res.json()) as {
      choices?: { message?: { content?: string } }[];
    };
    const content = json.choices?.[0]?.message?.content;
    if (!content) throw new Error("OpenBot chat endpoint returned no content");
    return content;
  }

  // MCP fallback: a single tool call, letting the runtime route it internally.
  const result = await callOpenBotTool("chat", { message });
  const text =
    typeof result === "string"
      ? result
      : JSON.stringify(result);
  return text;
}
