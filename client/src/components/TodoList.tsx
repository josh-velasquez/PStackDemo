import type { Todo } from "../types";
import { isOverdue } from "../lib";

export function TodoList(props: {
  todos: Todo[];
  flashId: number | null;
  onComplete: (id: number) => void;
  onReopen: (id: number) => void;
  onDelete: (id: number) => void;
}) {
  if (props.todos.length === 0) {
    return <p className="mt-5 text-center font-mono text-sm text-ink-soft">(no todos match)</p>;
  }

  return (
    <ul className="mt-2.5 grid list-none gap-2 p-0">
      {props.todos.map((todo) => {
        const overdue = isOverdue(todo);
        const border =
          todo.priority === "high"
            ? "border-l-high"
            : todo.priority === "low"
              ? "border-l-low"
              : "border-l-medium";
        return (
          <li
            key={todo.id}
            className={`grid grid-cols-[auto_1fr] items-start gap-3.5 rounded-2xl border border-transparent border-l-4 bg-white/60 px-4 py-3.5 transition sm:grid-cols-[auto_1fr_auto] ${border} ${
              todo.done ? "bg-ink-soft/10" : ""
            } ${props.flashId === todo.id ? "translate-x-0.5 border-flash/50 bg-flash/10" : ""}`}
          >
            <span className="pt-0.5 font-mono text-sm font-medium text-accent">#{todo.id}</span>
            <div className="min-w-0">
              <p className={`m-0 text-[1.05rem] font-semibold ${todo.done ? "text-ink-soft line-through" : ""}`}>
                {todo.text}
              </p>
              <p className="mt-1.5 flex flex-wrap gap-1.5">
                <span className="rounded-full bg-ink/5 px-2 py-0.5 font-mono text-[0.72rem]">{todo.priority}</span>
                <span className="rounded-full bg-ink/5 px-2 py-0.5 font-mono text-[0.72rem]">{todo.project}</span>
                <span
                  className={`rounded-full bg-ink/5 px-2 py-0.5 font-mono text-[0.72rem] ${
                    overdue ? "font-bold text-high" : ""
                  }`}
                >
                  {todo.due ? `due ${todo.due}` : "no due date"}
                </span>
              </p>
              {todo.notes ? <p className="mt-1.5 text-sm leading-snug text-ink-soft">{todo.notes}</p> : null}
            </div>
            <div className="col-span-2 grid grid-cols-2 gap-1.5 sm:col-span-1 sm:grid-cols-1">
              {todo.done ? (
                <button
                  type="button"
                  onClick={() => props.onReopen(todo.id)}
                  className="rounded-full border border-ink/10 px-3 py-1.5 text-xs font-bold hover:border-accent hover:bg-accent hover:text-white"
                >
                  Reopen
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => props.onComplete(todo.id)}
                  className="rounded-full border border-ink/10 px-3 py-1.5 text-xs font-bold hover:border-accent hover:bg-accent hover:text-white"
                >
                  Complete
                </button>
              )}
              <button
                type="button"
                onClick={() => props.onDelete(todo.id)}
                className="rounded-full border border-ink/10 px-3 py-1.5 text-xs font-bold hover:border-danger hover:bg-danger hover:text-white"
              >
                Delete
              </button>
            </div>
          </li>
        );
      })}
    </ul>
  );
}
