import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { resolve } from "node:path";
import { normalizeTodo, type Todo } from "./todos.ts";

const DEFAULT_PATH = resolve(process.cwd(), ".todos.json");

export function loadTodos(path = DEFAULT_PATH): Todo[] {
  if (!existsSync(path)) {
    return [];
  }
  const raw = readFileSync(path, "utf8");
  if (!raw.trim()) {
    return [];
  }
  const parsed = JSON.parse(raw) as unknown;
  if (!Array.isArray(parsed)) {
    throw new Error(`Corrupt todo store at ${path}`);
  }
  return parsed.map((row, index) => {
    if (!row || typeof row !== "object") {
      throw new Error(`Corrupt todo at index ${index}`);
    }
    const item = row as Partial<Todo>;
    if (typeof item.id !== "number" || typeof item.text !== "string") {
      throw new Error(`Corrupt todo at index ${index}`);
    }
    return normalizeTodo(item as Partial<Todo> & { text: string; id: number });
  });
}

export function saveTodos(todos: Todo[], path = DEFAULT_PATH): void {
  writeFileSync(path, JSON.stringify(todos, null, 2) + "\n", "utf8");
}
