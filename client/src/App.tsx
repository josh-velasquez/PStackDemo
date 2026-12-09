import { useCallback, useEffect, useMemo, useState } from "react";
import { api } from "./api";
import { filterAndSort } from "./lib";
import type {
  AddTodoInput,
  AuditEvent,
  BoardSummary,
  LiveUser,
  PublicUser,
  SortKey,
  StatusFilter,
  Todo,
} from "./types";
import { AuditPanel } from "./components/AuditPanel";
import { Composer } from "./components/Composer";
import { Login } from "./components/Login";
import { Summary } from "./components/Summary";
import { Toolbar } from "./components/Toolbar";
import { TodoList } from "./components/TodoList";

function can(role: PublicUser["role"], action: "mutate" | "admin") {
  if (action === "admin") return role === "admin";
  return role === "admin" || role === "member";
}

export default function App() {
  const [user, setUser] = useState<PublicUser | null>(null);
  const [authChecked, setAuthChecked] = useState(false);
  const [todos, setTodos] = useState<Todo[]>([]);
  const [summary, setSummary] = useState<BoardSummary | null>(null);
  const [audit, setAudit] = useState<AuditEvent[]>([]);
  const [status, setStatus] = useState<StatusFilter>("all");
  const [project, setProject] = useState("all");
  const [q, setQ] = useState("");
  const [sort, setSort] = useState<SortKey>("id");
  const [message, setMessage] = useState("");
  const [ok, setOk] = useState(false);
  const [flashId, setFlashId] = useState<number | null>(null);
  const [live, setLive] = useState<"connecting" | "live" | "offline">("connecting");
  const [lastLiveAt, setLastLiveAt] = useState<string | null>(null);
  const [liveUsers, setLiveUsers] = useState<LiveUser[]>([]);

  const applyPayload = useCallback(
    (data: { todos: Todo[]; all?: Todo[]; summary: BoardSummary; liveUsers?: LiveUser[] }) => {
      setTodos(data.all ?? data.todos);
      setSummary(data.summary);
      if (data.liveUsers) setLiveUsers(data.liveUsers);
    },
    [],
  );

  const setStatusMsg = (text: string, isOk = false) => {
    setMessage(text);
    setOk(isOk);
  };

  const refreshAudit = useCallback(async () => {
    if (!user || user.role !== "admin") {
      setAudit([]);
      return;
    }
    try {
      const data = await api.audit();
      setAudit(data.events);
    } catch {
      setAudit([]);
    }
  }, [user]);

  useEffect(() => {
    api
      .me()
      .then((data) => setUser(data.user))
      .catch(() => setUser(null))
      .finally(() => setAuthChecked(true));
  }, []);

  useEffect(() => {
    if (!user) return;

    api
      .list()
      .then(applyPayload)
      .catch((err: Error) => setStatusMsg(err.message));
    void refreshAudit();

    let source: EventSource | null = null;
    let timer: number | undefined;

    const connect = () => {
      setLive("connecting");
      source = new EventSource("/api/events");
      source.onopen = () => setLive("live");
      source.onmessage = (event) => {
        const data = JSON.parse(event.data) as {
          todos: Todo[];
          summary: BoardSummary;
          liveUsers?: LiveUser[];
        };
        applyPayload(data);
        setLive("live");
        setLastLiveAt(new Date().toLocaleTimeString());
      };
      source.onerror = () => {
        setLive("offline");
        source?.close();
        timer = window.setTimeout(connect, 1500);
      };
    };
    connect();

    return () => {
      source?.close();
      if (timer) window.clearTimeout(timer);
    };
  }, [user, applyPayload, refreshAudit]);

  const visible = useMemo(
    () => filterAndSort(todos, { status, project, q, sort }),
    [todos, status, project, q, sort],
  );

  if (!authChecked) {
    return <p className="p-8 font-mono text-sm text-ink-soft">Checking session…</p>;
  }

  if (!user) {
    return <Login onLogin={setUser} />;
  }

  async function onAdd(input: AddTodoInput) {
    const data = await api.add(input);
    applyPayload(data);
    setStatusMsg("Added", true);
    void refreshAudit();
  }

  async function onComplete(id: number) {
    const before = new Map(todos.map((t) => [t.id, t.done]));
    try {
      setStatusMsg(`Completing #${id}…`);
      const data = await api.complete(id);
      applyPayload(data);
      void refreshAudit();
      const newlyDone = data.todos.filter((t) => t.done && before.get(t.id) === false);
      const extras = newlyDone.filter((t) => t.id !== id);
      if (newlyDone.length === 0) {
        setStatusMsg(`No todo changed for #${id}`);
      } else if (extras.length > 0) {
        setFlashId(extras[0]!.id);
        window.setTimeout(() => setFlashId(null), 1600);
        setStatusMsg(
          `Asked for #${id}, also completed ${extras.map((t) => `#${t.id}`).join(", ")}`,
        );
      } else {
        setFlashId(id);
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
      void refreshAudit();
    } catch (err) {
      setStatusMsg(err instanceof Error ? err.message : String(err));
    }
  }

  async function onDelete(id: number) {
    try {
      applyPayload(await api.remove(id));
      setStatusMsg(`Deleted request for #${id}`);
      void refreshAudit();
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
          <p className="mt-3 max-w-[42ch] text-[1.02rem] leading-snug text-ink-soft">
            Multi-user board with live sync over SSE.
          </p>
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <span
              className={`rounded-full px-2.5 py-1 font-mono text-[0.72rem] ${
                live === "live"
                  ? "bg-accent text-white"
                  : live === "connecting"
                    ? "bg-flash/20 text-flash"
                    : "bg-danger/15 text-danger"
              }`}
              title={lastLiveAt ? `Last event ${lastLiveAt}` : "Waiting for events"}
            >
              {live === "live" ? "Live" : live === "connecting" ? "Connecting…" : "Offline"}
              {lastLiveAt ? ` · ${lastLiveAt}` : ""}
            </span>
            <span className="rounded-full bg-ink px-2.5 py-1 font-mono text-[0.72rem] text-[#f4faf7]">
              {user.name} · {user.role}
            </span>
            <span className="font-mono text-[0.72rem] text-ink-soft">
              {user.role === "admin"
                ? "all projects"
                : user.projects.length
                  ? user.projects.join(", ")
                  : "no projects"}
            </span>
            <button
              type="button"
              className="rounded-full border border-ink/15 px-2.5 py-1 text-xs font-semibold text-ink-soft hover:border-ink hover:text-ink"
              onClick={async () => {
                await api.logout();
                setUser(null);
                setTodos([]);
                setSummary(null);
                setAudit([]);
                setLiveUsers([]);
              }}
            >
              Sign out
            </button>
          </div>
          <p className="mt-2 font-mono text-[0.72rem] text-ink-soft">
            Online ({liveUsers.length}):{" "}
            {liveUsers.length
              ? liveUsers.map((u) => (u.id === user.id ? `${u.name} (you)` : u.name)).join(" · ")
              : "waiting for live users…"}
          </p>
        </div>
        <Summary summary={summary} />
      </header>

      <section className="rounded-[1.25rem] border border-ink/10 bg-[rgba(244,251,247,0.86)] p-[1.15rem] shadow-[0_24px_60px_rgba(16,36,31,0.14)] backdrop-blur-[14px]">
        {can(user.role, "mutate") ? (
          <Composer onAdd={onAdd} />
        ) : (
          <p className="mb-2 font-mono text-xs text-ink-soft">Viewer mode — reads only.</p>
        )}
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
          onComplete={can(user.role, "mutate") ? onComplete : async () => setStatusMsg("Forbidden: viewer cannot complete")}
          onReopen={can(user.role, "mutate") ? onReopen : async () => setStatusMsg("Forbidden: viewer cannot reopen")}
          onDelete={
            can(user.role, "admin")
              ? onDelete
              : async () => setStatusMsg("Forbidden: only admin can delete")
          }
        />
      </section>

      {can(user.role, "admin") ? (
        <section className="mt-4 rounded-[1.25rem] border border-ink/10 bg-white/40 p-4">
          <div className="mb-2 flex items-center justify-between gap-3">
            <h2 className="m-0 text-sm font-bold">Audit log</h2>
            <button
              type="button"
              className="text-xs font-semibold text-ink-soft hover:text-ink"
              onClick={() => void refreshAudit()}
            >
              Refresh
            </button>
          </div>
          <AuditPanel events={audit} />
        </section>
      ) : null}

      <footer className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2.5">
        {can(user.role, "admin") ? (
          <>
            <button
              type="button"
              className="rounded-[0.65rem] border border-dashed border-ink/15 px-2.5 py-1.5 text-sm font-semibold text-ink-soft hover:border-ink-soft hover:text-ink"
              onClick={async () => {
                applyPayload(await api.seed());
                setStatusMsg("Seeded demo board", true);
                void refreshAudit();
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
                void refreshAudit();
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
                void refreshAudit();
              }}
            >
              Reset
            </button>
          </>
        ) : (
          <span className="text-sm text-ink-soft">Admin actions hidden for {user.role}.</span>
        )}
        <span className="text-[0.82rem] text-ink-soft">
          cookie session · Vite <code className="font-mono text-[0.78rem]">:5173</code>
        </span>
      </footer>
    </main>
  );
}
