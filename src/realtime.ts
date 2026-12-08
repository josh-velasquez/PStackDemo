export type SseClient = {
  id: number;
  userId: string;
  res: { write: (chunk: string) => void };
};

export type RealtimeEvent = {
  kind: "complete" | "mutation" | "seed" | "file";
  actorUserId?: string;
};

/**
 * Who should receive a board snapshot over SSE.
 *
 * Intended for `complete`: notify every connection *except* the actor
 * (actor already applied the POST body; echo caused flicker).
 *
 * Planted bug: the filter is inverted — only the actor is notified — so other
 * users' boards stay stale until a full refresh. Seed/add/delete still fan out
 * to everyone, which makes Live look "healthy" during setup.
 */
export function clientsToNotify(clients: SseClient[], event: RealtimeEvent): SseClient[] {
  if (event.kind === "complete" && event.actorUserId) {
    return clients.filter((client) => client.userId === event.actorUserId);
  }
  return [...clients];
}

export function publish(clients: Iterable<SseClient>, event: RealtimeEvent, body: string): number {
  const targets = clientsToNotify([...clients], event);
  for (const client of targets) {
    client.res.write(body);
  }
  return targets.length;
}
