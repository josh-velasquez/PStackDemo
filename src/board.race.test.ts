import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { applyBoardMutation, getBoardRaceWindowMs, setBoardRaceWindowMs } from "./board.ts";
import { addTodo, completeTodo } from "./todos.ts";
import { loadTodos, saveTodos } from "./store.ts";

describe("concurrent board mutations (DESK-318)", () => {
  let dir: string;
  let path: string;
  let previousMs: number;

  beforeEach(() => {
    dir = mkdtempSync(join(tmpdir(), "desk-race-"));
    path = join(dir, ".todos.json");
    previousMs = getBoardRaceWindowMs();
    setBoardRaceWindowMs(80);
    let todos = addTodo([], { text: "alpha", project: "Demo" });
    todos = addTodo(todos, { text: "beta", project: "Demo" });
    saveTodos(todos, path);
  });

  afterEach(() => {
    setBoardRaceWindowMs(previousMs);
    rmSync(dir, { recursive: true, force: true });
  });

  it("keeps both completes when two mutates overlap", async () => {
    await Promise.all([
      applyBoardMutation((todos) => completeTodo(todos, 1), path),
      applyBoardMutation((todos) => completeTodo(todos, 2), path),
    ]);

    const final = loadTodos(path);
    expect(final.find((t) => t.id === 1)?.done).toBe(true);
    expect(final.find((t) => t.id === 2)?.done).toBe(true);
  });
});
