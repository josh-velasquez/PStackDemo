import { describe, expect, it } from "vitest";
import { clientsToNotify, forEachSubscriber, publish, type SseClient } from "./realtime.ts";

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

describe("fan-out with a failed write", () => {
  function clientsWithDeadMaya(received: string[]): SseClient[] {
    return [
      { id: 1, userId: "u_admin", res: { write: (body) => (received.push(`u_admin:${body}`), true) } },
      { id: 2, userId: "u_maya", res: { write: () => false } },
      { id: 3, userId: "u_owen", res: { write: (body) => (received.push(`u_owen:${body}`), true) } },
    ];
  }

  it("publish still reaches subscribers after one whose write returns false", () => {
    const received: string[] = [];
    publish(clientsWithDeadMaya(received), { kind: "mutation", actorUserId: "u_admin" }, "tick");
    expect(received).toEqual(["u_admin:tick", "u_owen:tick"]);
  });

  it("forEachSubscriber visits every target even when a write fails", () => {
    const received: string[] = [];
    const visited: string[] = [];
    forEachSubscriber(clientsWithDeadMaya(received), { kind: "seed" }, (client) => {
      visited.push(client.userId);
      return client.res.write("tick");
    });
    expect(visited).toEqual(["u_admin", "u_maya", "u_owen"]);
  });
});
