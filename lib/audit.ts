import { appendFile, mkdir, readFile } from "fs/promises";
import path from "path";

const DATA_DIR =
  process.env.OPENCOMOS_DATA_DIR ?? path.join(process.cwd(), "data");
const AUDIT_FILE = path.join(DATA_DIR, "audit.jsonl");

export type AuditEvent = {
  ts: string;
  kind: string;
  actor: string;
  detail: unknown;
};

/** Append one event to the JSONL audit log (append-only by design). */
export async function logAudit(
  kind: string,
  actor: string,
  detail: unknown,
): Promise<void> {
  const event: AuditEvent = {
    ts: new Date().toISOString(),
    kind,
    actor,
    detail,
  };
  await mkdir(DATA_DIR, { recursive: true });
  await appendFile(AUDIT_FILE, JSON.stringify(event) + "\n", "utf8");
}

/** Read the newest `limit` events (newest first). */
export async function readAudit(limit = 100): Promise<AuditEvent[]> {
  let raw: string;
  try {
    raw = await readFile(AUDIT_FILE, "utf8");
  } catch {
    return []; // no events yet — honest empty state, not a mock
  }
  const events: AuditEvent[] = [];
  for (const line of raw.split("\n")) {
    const trimmed = line.trim();
    if (!trimmed) continue;
    try {
      events.push(JSON.parse(trimmed) as AuditEvent);
    } catch {
      // a torn/partial line (e.g. crash mid-write) is skipped, never faked
    }
  }
  return events.reverse().slice(0, limit);
}
