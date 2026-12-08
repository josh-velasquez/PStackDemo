import { describe, expect, it } from "vitest";
import { clientsToNotify, publish, type SseClient } from "./realtime.ts";

function fakeClients(): SseClient[] {
  return [
    { id: 1, userId: "u_maya", res: { write: () => {} } },
    { id: 2, userId: "u_owen", res: { write: () => {} } },
    { id: 3, userId: "u_admin", res: { write: () => {} } },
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
  it("delivers to remaining subscribers when one write fails", () => {
    const received: string[] = [];
    const clients: SseClient[] = [
      {
        id: 1,
        userId: "u_admin",
        res: {
          write: () => {
            throw new Error("socket closed");
          },
        },
      },
      {
        id: 2,
        userId: "u_maya",
        res: { write: (chunk: string) => received.push(chunk) },
      },
      {
        id: 3,
        userId: "u_owen",
        res: { write: (chunk: string) => received.push(chunk) },
      },
    ];

    expect(() => publish(clients, { kind: "mutation", actorUserId: "u_maya" }, "data: ok\n\n")).not.toThrow();
    expect(received).toEqual(["data: ok\n\n", "data: ok\n\n"]);
  });
});
