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
 * `complete` notifies every connection *except* the actor (actor already
 * applied the POST body; echo caused flicker). Every other kind fans out to all.
 */
export function clientsToNotify(clients: SseClient[], event: RealtimeEvent): SseClient[] {
  if (event.kind === "complete" && event.actorUserId) {
    return clients.filter((client) => client.userId !== event.actorUserId);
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
