import type { Project, Todo } from "../todos.ts";
import type { Role, User } from "./users.ts";

export type Action =
  | "read"
  | "create"
  | "complete"
  | "reopen"
  | "update"
  | "delete"
  | "clear"
  | "seed"
  | "reset"
  | "audit";

const ROLE_RANK: Record<Role, number> = {
  viewer: 1,
  member: 2,
  admin: 3,
};

const ACTION_MIN_ROLE: Record<Action, Role> = {
  read: "viewer",
  create: "member",
  complete: "member",
  reopen: "member",
  update: "member",
  delete: "admin",
  clear: "admin",
  seed: "admin",
  reset: "admin",
  audit: "admin",
};

export function can(role: Role, action: Action): boolean {
  return ROLE_RANK[role] >= ROLE_RANK[ACTION_MIN_ROLE[action]];
}

export function canAccessProject(user: User, project: Project): boolean {
  if (user.role === "admin") return true;
  if (user.projects.length === 0) return true;
  return user.projects.includes(project);
}

/** Authorize mutating a specific todo for this user. */
export function assertCanMutateTodo(user: User, todos: Todo[], todoId: number, action: Action): Todo {
  if (!can(user.role, action)) {
    throw new Error(`Forbidden: ${user.role} cannot ${action}`);
  }
  const todo = todos.find((t) => t.id === todoId);
  if (!todo) {
    throw new Error(`No todo with id ${todoId}`);
  }
  if (!canAccessProject(user, todo.project)) {
    throw new Error(`Forbidden: no access to project ${todo.project}`);
  }
  return todo;
}
