import { describe, expect, it } from "vitest";
import {
  addTodo,
  completeTodo,
  deleteTodo,
  listTodos,
  reopenTodo,
  type Todo,
} from "./todos.ts";
import { isOverdue, queryTodos, summarize } from "./query.ts";
import { buildDemoTodos } from "./seed.ts";

describe("addTodo", () => {
  it("assigns incrementing ids starting at 1", () => {
    let todos = addTodo([], "buy milk");
    todos = addTodo(todos, { text: "walk dog", priority: "high", project: "Ops" });
    expect(todos.map((t) => t.id)).toEqual([1, 2]);
    expect(todos[1]?.priority).toBe("high");
    expect(todos[1]?.project).toBe("Ops");
  });

  it("rejects empty text", () => {
    expect(() => addTodo([], "  ")).toThrow(/empty/i);
  });
});

describe("listTodos", () => {
  it("returns todos sorted by id", () => {
    const mixed: Todo[] = [
      {
        id: 2,
        text: "b",
        notes: "",
        done: false,
        priority: "medium",
        project: "Demo",
        due: null,
        createdAt: "",
      },
      {
        id: 1,
        text: "a",
        notes: "",
        done: true,
        priority: "low",
        project: "Ops",
        due: null,
        createdAt: "",
      },
    ];
    expect(listTodos(mixed).map((t) => t.id)).toEqual([1, 2]);
  });
});

describe("completeTodo", () => {
  it("marks the todo with that id as done", () => {
    const todos = addTodo(addTodo([], "buy milk"), "walk dog");
    const next = completeTodo(todos, 1);
    expect(next.find((t) => t.id === 1)?.done).toBe(true);
    expect(next.find((t) => t.id === 2)?.done).toBe(false);
  });

  it("errors when the id does not exist", () => {
    const todos = addTodo([], "buy milk");
    expect(() => completeTodo(todos, 99)).toThrow(/No todo with id 99/);
  });
});

describe("deleteTodo", () => {
  it("removes the todo with that id", () => {
    const todos = addTodo(addTodo([], "buy milk"), "walk dog");
    const next = deleteTodo(todos, 1);
    expect(next.map((t) => t.id)).toEqual([2]);
  });
});

describe("reopenTodo", () => {
  it("marks a done todo open again", () => {
    let todos = addTodo([], "buy milk");
    todos = todos.map((t) => ({ ...t, done: true }));
    const next = reopenTodo(todos, 1);
    expect(next[0]?.done).toBe(false);
  });
});

describe("queryTodos", () => {
  it("filters by project and sorts by priority", () => {
    const todos = buildDemoTodos();
    const listed = queryTodos(todos, { project: "Demo", sort: "priority", status: "open" });
    expect(listed.every((t) => t.project === "Demo")).toBe(true);
    expect(listed[0]?.priority).toBe("high");
  });
});

describe("isOverdue", () => {
  it("marks past-due open todos as overdue", () => {
    const todo = addTodo([], { text: "late", due: "2020-01-01" })[0]!;
    expect(isOverdue(todo, "2026-12-07")).toBe(true);
  });

  it("does not treat due-today as overdue", () => {
    const todo = addTodo([], { text: "today", due: "2026-12-07" })[0]!;
    expect(isOverdue(todo, "2026-12-07")).toBe(false);
  });
});

describe("summarize", () => {
  it("counts open high-priority work", () => {
    const stats = summarize(buildDemoTodos(), "2099-01-01");
    expect(stats.total).toBe(6);
    expect(stats.highOpen).toBeGreaterThan(0);
  });
});
