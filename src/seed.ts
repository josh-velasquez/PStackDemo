import { addTodo, type Todo } from "./todos.ts";

function daysFromToday(offset: number): string {
  const d = new Date();
  d.setUTCDate(d.getUTCDate() + offset);
  return d.toISOString().slice(0, 10);
}

/** Rich fixture for the live demo. Ids end up 1..6 in add order. */
export function buildDemoTodos(): Todo[] {
  let todos: Todo[] = [];
  const rows = [
    {
      text: "buy milk",
      notes: "Oat milk if they have it",
      priority: "medium" as const,
      project: "Personal" as const,
      due: daysFromToday(0),
    },
    {
      text: "walk dog",
      notes: "Evening loop around the park",
      priority: "low" as const,
      project: "Personal" as const,
      due: daysFromToday(1),
    },
    {
      text: "write slides",
      notes: "pstack 15-minute arc + backup prompts",
      priority: "high" as const,
      project: "Demo" as const,
      due: daysFromToday(0),
    },
    {
      text: "check staging deploy",
      notes: "Confirm Desk UI is up on the demo laptop",
      priority: "high" as const,
      project: "Ops" as const,
      due: daysFromToday(-1),
    },
    {
      text: "record before/after clip",
      notes: "Two browsers: complete here, watch the other stay stale",
      priority: "medium" as const,
      project: "Demo" as const,
      due: daysFromToday(2),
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
