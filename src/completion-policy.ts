import type { Todo } from "./todos.ts";
import type { User } from "./auth/users.ts";

/**
 * After a member completes a task, also complete checklist children whose notes
 * contain an explicit `parent:#<id>` link. Admins skip this (raw complete only).
 */
export function applyMemberCompletionPolicy(
  user: User,
  todos: Todo[],
  completedId: number,
): Todo[] {
  if (user.role !== "member") {
    return todos;
  }

  const completed = todos.find((t) => t.id === completedId);
  if (!completed?.done) {
    return todos;
  }

  const marker = `parent:#${completedId}`;
  return todos.map((todo) => {
    if (todo.id === completedId || todo.done) return todo;
    if (todo.notes.includes(marker)) {
      return { ...todo, done: true };
    }
    return todo;
  });
}

export function collateralCompletions(
  before: Todo[],
  after: Todo[],
  requestedId: number,
): number[] {
  return after
    .filter((todo) => {
      const was = before.find((b) => b.id === todo.id);
      return todo.done && was && !was.done && todo.id !== requestedId;
    })
    .map((todo) => todo.id);
}
