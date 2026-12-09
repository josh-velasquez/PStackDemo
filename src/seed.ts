import { addTodo, type Todo } from "./todos.ts";

function daysFromToday(offset: number): string {
  const d = new Date();
  d.setUTCDate(d.getUTCDate() + offset);
  return d.toISOString().slice(0, 10);
}

export function buildDemoTodos(): Todo[] {
  let todos: Todo[] = [];
  const rows = [
    {
      text: "write slides",
      notes: "Deck outline and talking points",
      priority: "high" as const,
      project: "Demo" as const,
      due: daysFromToday(0),
    },
    {
      text: "record before/after clip",
      notes: "Short clip for the launch post",
      priority: "medium" as const,
      project: "Demo" as const,
      due: daysFromToday(2),
    },
    {
      text: "polish landing copy",
      notes: "Hero + CTA pass",
      priority: "medium" as const,
      project: "Demo" as const,
      due: daysFromToday(1),
    },
    {
      text: "buy milk",
      notes: "Oat milk if they have it",
      priority: "medium" as const,
      project: "Personal" as const,
      due: daysFromToday(0),
    },
    {
      text: "check staging deploy",
      notes: "Confirm Desk UI is up",
      priority: "high" as const,
      project: "Ops" as const,
      due: daysFromToday(-1),
    },
    {
      text: "expense March GPU invoice",
      notes: "",
      priority: "low" as const,
      project: "Ops" as const,
      due: null,
    },
  ];

  for (const row of rows) {
    todos = addTodo(todos, row);
  }
  return todos;
}
