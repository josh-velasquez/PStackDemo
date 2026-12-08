export type Priority = "high" | "medium" | "low";
export type Project = "Demo" | "Ops" | "Personal";
export type StatusFilter = "all" | "open" | "done" | "overdue";
export type SortKey = "id" | "due" | "priority" | "project";

export type Todo = {
  id: number;
  text: string;
  notes: string;
  done: boolean;
  priority: Priority;
  project: Project;
  due: string | null;
  createdAt: string;
};

export type BoardSummary = {
  total: number;
  open: number;
  done: number;
  overdue: number;
  highOpen: number;
};

export type BoardPayload = {
  todos: Todo[];
  all?: Todo[];
  summary: BoardSummary;
};

export type AddTodoInput = {
  text: string;
  notes?: string;
  priority?: Priority;
  project?: Project;
  due?: string | null;
};
