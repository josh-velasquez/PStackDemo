export type SseClient = {
  id: number;
  userId: string;
  res: { write: (chunk: string) => void };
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
  fn: (client: SseClient) => void,
): number {
  const targets = clientsToNotify([...clients], event);
  for (const client of targets) {
    fn(client);
  }
  return targets.length;
}

export function publish(clients: Iterable<SseClient>, event: RealtimeEvent, body: string): number {
  return forEachSubscriber(clients, event, (client) => {
    client.res.write(body);
  });
}
