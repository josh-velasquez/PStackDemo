import { describe, expect, it } from "vitest";
import { authenticate } from "./auth/users.ts";
import { buildDemoTodos } from "./seed.ts";
import { boardPayloadFor } from "./scope.ts";

describe("boardPayloadFor", () => {
  it("limits Owen to Demo and Ops tasks", () => {
    const owen = authenticate("owen@desk.dev", "desk-owen")!;
    const payload = boardPayloadFor(owen, buildDemoTodos());
    expect(payload.todos.length).toBeGreaterThan(0);
    expect(payload.todos.every((t) => t.project === "Demo" || t.project === "Ops")).toBe(true);
    expect(payload.todos.some((t) => t.project === "Demo")).toBe(true);
    expect(payload.todos.every((t) => t.project !== "Personal")).toBe(true);
    expect(payload.summary.total).toBe(payload.todos.length);
  });
});
