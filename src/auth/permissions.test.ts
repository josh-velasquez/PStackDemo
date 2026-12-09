import { describe, expect, it } from "vitest";
import { addTodo } from "../todos.ts";
import { assertCanMutateTodo, can, canAccessProject } from "./permissions.ts";
import { authenticate } from "./users.ts";

describe("can", () => {
  it("lets members complete but not seed", () => {
    expect(can("member", "complete")).toBe(true);
    expect(can("member", "seed")).toBe(false);
    expect(can("viewer", "complete")).toBe(false);
    expect(can("admin", "delete")).toBe(true);
  });
});

describe("canAccessProject", () => {
  it("scopes members to assigned projects", () => {
    const maya = authenticate("maya@desk.dev", "desk-maya")!;
    const owen = authenticate("owen@desk.dev", "desk-owen")!;
    expect(canAccessProject(maya, "Personal")).toBe(true);
    expect(canAccessProject(maya, "Demo")).toBe(true);
    expect(canAccessProject(maya, "Ops")).toBe(false);
    expect(canAccessProject(owen, "Demo")).toBe(true);
    expect(canAccessProject(owen, "Ops")).toBe(true);
    expect(canAccessProject(owen, "Personal")).toBe(false);
  });
});

describe("assertCanMutateTodo", () => {
  it("authorizes the todo with that id for project ACL", () => {
    const maya = authenticate("maya@desk.dev", "desk-maya")!;
    const todos = addTodo(addTodo([], { text: "buy milk", project: "Personal" }), {
      text: "walk dog",
      project: "Personal",
    });
    const todo = assertCanMutateTodo(maya, todos, 1, "complete");
    expect(todo.id).toBe(1);
    expect(todo.text).toBe("buy milk");
  });
});
