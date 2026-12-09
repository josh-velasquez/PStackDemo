export type Priority = "high" | "medium" | "low";
export type Project = "Demo" | "Ops" | "Personal";
export type StatusFilter = "all" | "open" | "done" | "overdue";
export type SortKey = "id" | "due" | "priority" | "project";
export type Role = "admin" | "member" | "viewer";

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

export type LiveUser = {
  id: string;
  name: string;
  role: Role;
};

export type BoardPayload = {
  todos: Todo[];
  all?: Todo[];
  summary: BoardSummary;
  liveUsers?: LiveUser[];
};

export type AddTodoInput = {
  text: string;
  notes?: string;
  priority?: Priority;
  project?: Project;
  due?: string | null;
};

export type PublicUser = {
  id: string;
  email: string;
  name: string;
  role: Role;
  projects: Project[];
};

export type DemoAccount = {
  email: string;
  name: string;
  role: Role;
  password: string;
};

export type AuditEvent = {
  id: number;
  at: string;
  userId: string;
  email: string;
  action: string;
  detail: string;
};
