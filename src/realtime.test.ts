import { describe, expect, it } from "vitest";
import { clientsToNotify, type SseClient } from "./realtime.ts";

function fakeClients(): SseClient[] {
  return [
    { id: 1, userId: "u_maya", res: { write: () => {} } },
    { id: 2, userId: "u_owen", res: { write: () => {} } },
    { id: 3, userId: "u_maya", res: { write: () => {} } }, // second Maya tab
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
    // Intended: Owen + not the Maya tabs (actor already has POST response)
    // At minimum every non-actor must be included.
    expect(notified.some((c) => c.userId === "u_owen")).toBe(true);
    expect(notified.every((c) => c.userId !== "u_maya")).toBe(true);
  });
});
