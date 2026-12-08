import { useCallback, useEffect, useMemo, useState } from "react";
import { api } from "./api";
import { filterAndSort } from "./lib";
import type { AddTodoInput, BoardSummary, SortKey, StatusFilter, Todo } from "./types";
import { Composer } from "./components/Composer";
import { Summary } from "./components/Summary";
import { Toolbar } from "./components/Toolbar";
import { TodoList } from "./components/TodoList";

export default function App() {
  const [todos, setTodos] = useState<Todo[]>([]);
  const [summary, setSummary] = useState<BoardSummary | null>(null);
  const [status, setStatus] = useState<StatusFilter>("all");
  const [project, setProject] = useState("all");
  const [q, setQ] = useState("");
  const [sort, setSort] = useState<SortKey>("id");
  const [message, setMessage] = useState("");
  const [ok, setOk] = useState(false);
  const [flashId, setFlashId] = useState<number | null>(null);

  const applyPayload = useCallback((data: { todos: Todo[]; all?: Todo[]; summary: BoardSummary }) => {
    setTodos(data.all ?? data.todos);
    setSummary(data.summary);
  }, []);

  const setStatusMsg = (text: string, isOk = false) => {
    setMessage(text);
    setOk(isOk);
  };

  useEffect(() => {
    api
      .list()
      .then(applyPayload)
      .catch((err: Error) => setStatusMsg(err.message));

    let source: EventSource | null = null;
    let timer: number | undefined;

    const connect = () => {
      source = new EventSource("/api/events");
      source.onmessage = (event) => {
        const data = JSON.parse(event.data) as { todos: Todo[]; summary: BoardSummary };
        applyPayload(data);
      };
      source.onerror = () => {
        source?.close();
        timer = window.setTimeout(connect, 1500);
      };
    };
    connect();

    return () => {
      source?.close();
      if (timer) window.clearTimeout(timer);
    };
  }, [applyPayload]);

  const visible = useMemo(
    () => filterAndSort(todos, { status, project, q, sort }),
    [todos, status, project, q, sort],
  );

  async function onAdd(input: AddTodoInput) {
    const data = await api.add(input);
    applyPayload(data);
    setStatusMsg("Added", true);
  }

  async function onComplete(id: number) {
    const before = new Map(todos.map((t) => [t.id, t.done]));
    try {
      setStatusMsg(`Completing #${id}…`);
      const data = await api.complete(id);
      applyPayload(data);
      const marked = data.todos.find((t) => t.done && before.get(t.id) === false);
      if (!marked) {
        setStatusMsg(`No todo changed for #${id}`);
      } else if (marked.id !== id) {
        setFlashId(marked.id);
        window.setTimeout(() => setFlashId(null), 1200);
        setStatusMsg(`Asked for #${id}, marked #${marked.id} instead`);
      } else {
        setFlashId(marked.id);
        window.setTimeout(() => setFlashId(null), 1200);
        setStatusMsg(`Completed #${id}`, true);
      }
    } catch (err) {
      setStatusMsg(err instanceof Error ? err.message : String(err));
    }
  }

  async function onReopen(id: number) {
    try {
      applyPayload(await api.reopen(id));
      setStatusMsg(`Reopened #${id}`, true);
    } catch (err) {
      setStatusMsg(err instanceof Error ? err.message : String(err));
    }
  }

  async function onDelete(id: number) {
    try {
      applyPayload(await api.remove(id));
      setStatusMsg(`Deleted request for #${id}`);
    } catch (err) {
      setStatusMsg(err instanceof Error ? err.message : String(err));
    }
  }

  return (
    <main className="relative z-10 mx-auto w-[min(980px,calc(100%-2rem))] py-[7vh] pb-16">
      <header className="mb-6 flex flex-col items-start justify-between gap-6 sm:flex-row sm:items-end">
        <div>
          <p className="m-0 font-display text-[clamp(3.2rem,8vw,5rem)] font-extrabold leading-none tracking-tight">
            Desk
          </p>
          <p className="mt-3 max-w-[36ch] text-[1.02rem] leading-snug text-ink-soft">
            React + Tailwind client, Node API, shared store — planted complete/delete index bugs for the live demo.
          </p>
        </div>
        <Summary summary={summary} />
      </header>

      <section className="rounded-[1.25rem] border border-ink/10 bg-[rgba(244,251,247,0.86)] p-[1.15rem] shadow-[0_24px_60px_rgba(16,36,31,0.14)] backdrop-blur-[14px]">
        <Composer onAdd={onAdd} />
        <Toolbar
          status={status}
          project={project}
          q={q}
          sort={sort}
          onStatus={setStatus}
          onProject={setProject}
          onQuery={setQ}
          onSort={setSort}
        />
        <p className={`mt-3 min-h-5 font-mono text-xs ${ok ? "text-accent" : "text-flash"}`} role="status">
          {message}
        </p>
        <TodoList
          todos={visible}
          flashId={flashId}
          onComplete={onComplete}
          onReopen={onReopen}
          onDelete={onDelete}
        />
      </section>

      <footer className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2.5">
        <button
          type="button"
          className="rounded-[0.65rem] border border-dashed border-ink/15 px-2.5 py-1.5 text-sm font-semibold text-ink-soft hover:border-ink-soft hover:text-ink"
          onClick={async () => {
            applyPayload(await api.seed());
            setStatusMsg("Seeded demo board", true);
          }}
        >
          Seed demo board
        </button>
        <button
          type="button"
          className="rounded-[0.65rem] border border-dashed border-ink/15 px-2.5 py-1.5 text-sm font-semibold text-ink-soft hover:border-ink-soft hover:text-ink"
          onClick={async () => {
            applyPayload(await api.clearCompleted());
            setStatusMsg("Cleared completed", true);
          }}
        >
          Clear completed
        </button>
        <button
          type="button"
          className="rounded-[0.65rem] border border-dashed border-ink/15 px-2.5 py-1.5 text-sm font-semibold text-ink-soft hover:border-ink-soft hover:text-ink"
          onClick={async () => {
            applyPayload(await api.reset());
            setStatusMsg("Reset", true);
          }}
        >
          Reset
        </button>
        <span className="text-[0.82rem] text-ink-soft">
          Vite <code className="font-mono text-[0.78rem]">:5173</code> → API{" "}
          <code className="font-mono text-[0.78rem]">:3847</code>
        </span>
      </footer>
    </main>
  );
}
