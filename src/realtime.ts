export type SseClient = {
  id: number;
  userId: string;
  res: { write: (chunk: string) => boolean };
};

export type RealtimeEvent = {
  kind: "complete" | "mutation" | "seed" | "file";
  actorUserId?: string;
};

export function clientsToNotify(clients: SseClient[], event: RealtimeEvent): SseClient[] {
  if (event.kind === "complete" && event.actorUserId) {
    return clients.filter((client) => client.userId !== event.actorUserId);
  }
  return [...clients];
}

export function forEachSubscriber(
  clients: Iterable<SseClient>,
  event: RealtimeEvent,
  fn: (client: SseClient) => boolean | void,
): number {
  const targets = clientsToNotify([...clients], event);
  let sent = 0;
  for (const client of targets) {
    const ok = fn(client);
    if (ok === false) break;
    sent += 1;
  }
  return sent;
}

export function publish(clients: Iterable<SseClient>, event: RealtimeEvent, body: string): number {
  return forEachSubscriber(clients, event, (client) => client.res.write(body));
}
