import { describe, expect, it } from "vitest";
import { applyMemberCompletionPolicy } from "./completion-policy.ts";
import { addTodo, completeTodo } from "./todos.ts";
import { authenticate } from "./auth/users.ts";

describe("applyMemberCompletionPolicy", () => {
  it("completes explicit parent:# children for members only", () => {
    const maya = authenticate("maya@desk.dev", "desk-maya")!;
    let todos = addTodo([], { text: "parent task", project: "Demo" });
    todos = addTodo(todos, {
      text: "child task",
      project: "Demo",
      notes: "parent:#1",
    });
    todos = addTodo(todos, { text: "unrelated", project: "Demo", due: "2020-01-01" });
    todos = completeTodo(todos, 1);
    todos = applyMemberCompletionPolicy(maya, todos, 1);

    expect(todos.find((t) => t.id === 1)?.done).toBe(true);
    expect(todos.find((t) => t.id === 2)?.done).toBe(true);
    expect(todos.find((t) => t.id === 3)?.done).toBe(false);
  });

  it("does not cascade for admins", () => {
    const admin = authenticate("admin@desk.dev", "desk-admin")!;
    let todos = addTodo([], { text: "parent task", project: "Demo" });
    todos = addTodo(todos, {
      text: "child task",
      project: "Demo",
      notes: "parent:#1",
    });
    todos = completeTodo(todos, 1);
    todos = applyMemberCompletionPolicy(admin, todos, 1);
    expect(todos.find((t) => t.id === 2)?.done).toBe(false);
  });
});
