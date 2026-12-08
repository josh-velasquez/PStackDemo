export type Priority = "high" | "medium" | "low";
export type Project = "Demo" | "Ops" | "Personal";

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

export type AddTodoInput = {
  text: string;
  notes?: string;
  priority?: Priority;
  project?: Project;
  due?: string | null;
};

export function nextId(todos: Todo[]): number {
  return todos.reduce((max, t) => Math.max(max, t.id), 0) + 1;
}

export function normalizeTodo(raw: Partial<Todo> & { text: string; id: number }): Todo {
  return {
    id: raw.id,
    text: raw.text,
    notes: raw.notes ?? "",
    done: Boolean(raw.done),
    priority: raw.priority ?? "medium",
    project: raw.project ?? "Demo",
    due: raw.due ?? null,
    createdAt: raw.createdAt ?? new Date().toISOString(),
  };
}

export function addTodo(todos: Todo[], input: AddTodoInput | string): Todo[] {
  const data = typeof input === "string" ? { text: input } : input;
  const trimmed = data.text.trim();
  if (!trimmed) {
    throw new Error("Todo text cannot be empty");
  }
  if (data.due && !/^\d{4}-\d{2}-\d{2}$/.test(data.due)) {
    throw new Error(`Invalid due date: ${data.due}`);
  }
  const todo = normalizeTodo({
    id: nextId(todos),
    text: trimmed,
    notes: data.notes?.trim() ?? "",
    done: false,
    priority: data.priority ?? "medium",
    project: data.project ?? "Demo",
    due: data.due ?? null,
    createdAt: new Date().toISOString(),
  });
  return [...todos, todo];
}

export function listTodos(todos: Todo[]): Todo[] {
  return [...todos].sort((a, b) => a.id - b.id);
}

export function completeTodo(todos: Todo[], id: number): Todo[] {
  if (!Number.isInteger(id) || id < 0) {
    throw new Error(`Invalid todo id: ${id}`);
  }
  if (!todos.some((t) => t.id === id)) {
    throw new Error(`No todo with id ${id}`);
  }
  return todos.map((t) => (t.id === id ? { ...t, done: true } : t));
}

export function reopenTodo(todos: Todo[], id: number): Todo[] {
  const todo = todos.find((t) => t.id === id);
  if (!todo) {
    throw new Error(`No todo with id ${id}`);
  }
  return todos.map((t) => (t.id === id ? { ...t, done: false } : t));
}

export function deleteTodo(todos: Todo[], id: number): Todo[] {
  if (!Number.isInteger(id) || id < 0) {
    throw new Error(`Invalid todo id: ${id}`);
  }
  if (!todos.some((t) => t.id === id)) {
    throw new Error(`No todo with id ${id}`);
  }
  return todos.filter((t) => t.id !== id);
}

export function updateTodo(
  todos: Todo[],
  id: number,
  patch: Partial<Pick<Todo, "text" | "notes" | "priority" | "project" | "due">>,
): Todo[] {
  if (!todos.some((t) => t.id === id)) {
    throw new Error(`No todo with id ${id}`);
  }
  if (patch.text !== undefined && !patch.text.trim()) {
    throw new Error("Todo text cannot be empty");
  }
  if (patch.due && !/^\d{4}-\d{2}-\d{2}$/.test(patch.due)) {
    throw new Error(`Invalid due date: ${patch.due}`);
  }
  return todos.map((t) => {
    if (t.id !== id) return t;
    return {
      ...t,
      ...patch,
      text: patch.text?.trim() ?? t.text,
      notes: patch.notes !== undefined ? patch.notes.trim() : t.notes,
    };
  });
}

export function clearCompleted(todos: Todo[]): Todo[] {
  return todos.filter((t) => !t.done);
}

export function formatTodo(todo: Todo): string {
  const mark = todo.done ? "x" : " ";
  const due = todo.due ? ` due:${todo.due}` : "";
  return `[${mark}] #${todo.id} (${todo.priority}/${todo.project})${due} ${todo.text}`;
}
