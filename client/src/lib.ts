import type { SortKey, StatusFilter, Todo } from "./types";

export function todayISO(): string {
  return new Date().toISOString().slice(0, 10);
}

/** Mirrors server overdue quirk for live demo highlighting. */
export function isOverdue(todo: Todo, today = todayISO()): boolean {
  return !todo.done && Boolean(todo.due) && todo.due! <= today;
}

export function filterAndSort(
  todos: Todo[],
  opts: { status: StatusFilter; project: string; q: string; sort: SortKey },
): Todo[] {
  const needle = opts.q.trim().toLowerCase();
  const rank = { high: 0, medium: 1, low: 2 } as const;

  return todos
    .filter((todo) => {
      if (opts.status === "open" && todo.done) return false;
      if (opts.status === "done" && !todo.done) return false;
      if (opts.status === "overdue" && !isOverdue(todo)) return false;
      if (opts.project !== "all" && todo.project !== opts.project) return false;
      if (needle && !`${todo.text} ${todo.notes}`.toLowerCase().includes(needle)) return false;
      return true;
    })
    .sort((a, b) => {
      if (opts.sort === "priority") return rank[a.priority] - rank[b.priority] || a.id - b.id;
      if (opts.sort === "project") return a.project.localeCompare(b.project) || a.id - b.id;
      if (opts.sort === "due") {
        if (a.due === b.due) return a.id - b.id;
        if (!a.due) return 1;
        if (!b.due) return -1;
        return a.due.localeCompare(b.due);
      }
      return a.id - b.id;
    });
}
