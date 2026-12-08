import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";

export type AuditEvent = {
  id: number;
  at: string;
  userId: string;
  email: string;
  action: string;
  detail: string;
};

const STORE = resolve(process.cwd(), ".audit.json");

function load(): AuditEvent[] {
  if (!existsSync(STORE)) return [];
  const raw = readFileSync(STORE, "utf8");
  if (!raw.trim()) return [];
  return JSON.parse(raw) as AuditEvent[];
}

function save(events: AuditEvent[]): void {
  writeFileSync(STORE, JSON.stringify(events, null, 2) + "\n", "utf8");
}

export function recordAudit(
  user: { id: string; email: string },
  action: string,
  detail: string,
): AuditEvent {
  const events = load();
  const event: AuditEvent = {
    id: (events.at(-1)?.id ?? 0) + 1,
    at: new Date().toISOString(),
    userId: user.id,
    email: user.email,
    action,
    detail,
  };
  events.push(event);
  save(events.slice(-200));
  return event;
}

export function listAudit(limit = 40): AuditEvent[] {
  return load().slice(-limit).reverse();
}

export function clearAudit(): void {
  save([]);
}
