import { canAccessProject } from "./auth/permissions.ts";
import type { User } from "./auth/users.ts";
import { summarize, type BoardSummary } from "./query.ts";
import type { Todo } from "./todos.ts";

export type BoardPayload = {
  todos: Todo[];
  summary: BoardSummary;
};

export function visibleTodosFor(user: User, todos: Todo[]): Todo[] {
  return todos.filter((todo) => canAccessProject(user, todo.project));
}

export function boardPayloadFor(user: User, todos: Todo[]): BoardPayload {
  const visible = visibleTodosFor(user, todos);
  return { todos: visible, summary: summarize(visible) };
}
