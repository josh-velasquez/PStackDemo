import { describe, expect, it } from "vitest";
import { clientsToNotify, publish, type SseClient } from "./realtime.ts";

function fakeClients(): SseClient[] {
  return [
    { id: 1, userId: "u_maya", res: { write: () => true } },
    { id: 2, userId: "u_owen", res: { write: () => true } },
    { id: 3, userId: "u_admin", res: { write: () => true } },
  ];
}

describe("clientsToNotify", () => {
  it("fans out seed/mutation events to every subscriber", () => {
    const clients = fakeClients();
    expect(clientsToNotify(clients, { kind: "seed" })).toHaveLength(3);
    expect(clientsToNotify(clients, { kind: "mutation", actorUserId: "u_maya" })).toHaveLength(3);
  });

  it("on complete, notifies other subscribers and skips the acting user", () => {
    const clients = fakeClients();
    const notified = clientsToNotify(clients, { kind: "complete", actorUserId: "u_maya" });
    expect(notified.some((c) => c.userId === "u_owen")).toBe(true);
    expect(notified.every((c) => c.userId !== "u_maya")).toBe(true);
  });
});

describe("publish", () => {
  it("keeps fanning out after a middle subscriber write returns false", () => {
    const received: string[] = [];
    const clients: SseClient[] = [
      { id: 1, userId: "u_maya", res: { write: (chunk) => (received.push(`maya:${chunk}`), true) } },
      { id: 2, userId: "u_owen", res: { write: () => false } },
      { id: 3, userId: "u_admin", res: { write: (chunk) => (received.push(`admin:${chunk}`), true) } },
    ];

    const sent = publish(clients, { kind: "mutation" }, "board");

    expect(sent).toBe(2);
    expect(received).toEqual(["maya:board", "admin:board"]);
  });
});
