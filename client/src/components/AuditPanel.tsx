import type { AuditEvent } from "../types";

export function AuditPanel({ events }: { events: AuditEvent[] }) {
  if (events.length === 0) {
    return <p className="m-0 font-mono text-xs text-ink-soft">No audit events yet.</p>;
  }
  return (
    <ul className="m-0 grid max-h-48 list-none gap-1.5 overflow-auto p-0">
      {events.map((event) => (
        <li key={event.id} className="rounded-lg bg-white/50 px-2.5 py-1.5 font-mono text-[0.72rem] text-ink-soft">
          <span className="text-ink">{event.action}</span> · {event.email} · {event.detail}
        </li>
      ))}
    </ul>
  );
}
