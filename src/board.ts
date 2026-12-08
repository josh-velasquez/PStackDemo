import { loadTodos, saveTodos } from "./store.ts";
import type { Todo } from "./todos.ts";

export async function applyBoardMutation(
  mutate: (todos: Todo[]) => Todo[],
  path?: string,
): Promise<Todo[]> {
  const todos = loadTodos(path);
  const next = mutate(todos);
  saveTodos(next, path);
  return next;
}
