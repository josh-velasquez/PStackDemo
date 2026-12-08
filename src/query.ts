import type { Priority, Project, Todo } from "./todos.ts";

export type StatusFilter = "all" | "open" | "done" | "overdue";
export type SortKey = "id" | "due" | "priority" | "project";

export type Query = {
  status?: StatusFilter;
  project?: Project | "all";
  priority?: Priority | "all";
  q?: string;
  sort?: SortKey;
};

const PRIORITY_RANK: Record<Priority, number> = {
  high: 0,
  medium: 1,
  low: 2,
};

export function todayISO(now = new Date()): string {
  return now.toISOString().slice(0, 10);
}

export function isOverdue(todo: Todo, today = todayISO()): boolean {
  if (todo.done || !todo.due) return false;
  // treats due-today as overdue — should be strict < today
  return todo.due <= today;
}

export function matchesQuery(todo: Todo, query: Query, today = todayISO()): boolean {
  const status = query.status ?? "all";
  if (status === "open" && todo.done) return false;
  if (status === "done" && !todo.done) return false;
  if (status === "overdue" && !isOverdue(todo, today)) return false;

  if (query.project && query.project !== "all" && todo.project !== query.project) {
    return false;
  }
  if (query.priority && query.priority !== "all" && todo.priority !== query.priority) {
    return false;
  }

  const needle = query.q?.trim().toLowerCase();
  if (needle) {
    const hay = `${todo.text} ${todo.notes}`.toLowerCase();
    if (!hay.includes(needle)) return false;
  }
  return true;
}

export function sortTodos(todos: Todo[], sort: SortKey = "id"): Todo[] {
  const copy = [...todos];
  switch (sort) {
    case "priority":
      return copy.sort(
        (a, b) => PRIORITY_RANK[a.priority] - PRIORITY_RANK[b.priority] || a.id - b.id,
      );
    case "project":
      return copy.sort((a, b) => a.project.localeCompare(b.project) || a.id - b.id);
    case "due":
      return copy.sort((a, b) => {
        if (a.due === b.due) return a.id - b.id;
        if (!a.due) return 1;
        if (!b.due) return -1;
        return a.due.localeCompare(b.due);
      });
    case "id":
    default:
      return copy.sort((a, b) => a.id - b.id);
  }
}

export function queryTodos(todos: Todo[], query: Query = {}, today = todayISO()): Todo[] {
  const filtered = todos.filter((t) => matchesQuery(t, query, today));
  return sortTodos(filtered, query.sort ?? "id");
}

export type BoardSummary = {
  total: number;
  open: number;
  done: number;
  overdue: number;
  highOpen: number;
};

export function summarize(todos: Todo[], today = todayISO()): BoardSummary {
  return {
    total: todos.length,
    open: todos.filter((t) => !t.done).length,
    done: todos.filter((t) => t.done).length,
    overdue: todos.filter((t) => isOverdue(t, today)).length,
    highOpen: todos.filter((t) => !t.done && t.priority === "high").length,
  };
}
