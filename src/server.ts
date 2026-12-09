import express from "express";
import cors from "cors";
import {
  addTodo,
  clearCompleted,
  completeTodo,
  deleteTodo,
  reopenTodo,
  updateTodo,
  type AddTodoInput,
  type Todo,
} from "./todos.ts";
import { queryTodos, summarize, type Query, type SortKey, type StatusFilter } from "./query.ts";
import type { Priority, Project } from "./todos.ts";
import { loadTodos } from "./store.ts";
import { applyBoardMutation } from "./board.ts";
import { buildDemoTodos } from "./seed.ts";
import { listAudit, recordAudit } from "./auth/audit.ts";
import { serializeCookie } from "./auth/cookies.ts";
import {
  attachUser,
  publicUser,
  requireAuth,
  requirePermission,
  type AuthedRequest,
} from "./auth/middleware.ts";
import { assertCanMutateTodo, canAccessProject } from "./auth/permissions.ts";
import { createSession, destroySession, SESSION_COOKIE } from "./auth/sessions.ts";
import { authenticate, findUserById, listDemoAccounts } from "./auth/users.ts";
import { parseCookies } from "./auth/cookies.ts";
import { applyMemberCompletionPolicy, collateralCompletions } from "./completion-policy.ts";
import { forEachSubscriber, type RealtimeEvent, type SseClient } from "./realtime.ts";
import { boardPayloadFor } from "./scope.ts";

const PORT = Number(process.env.PORT) || 3847;
const app = express();

app.use(
  cors({
    origin: ["http://localhost:5173", "http://127.0.0.1:5173"],
    credentials: true,
  }),
);
app.use(express.json());
app.use(attachUser);

let nextClientId = 1;
/** One live stream per user — a new connect replaces any prior entry. */
const sseClients = new Map<string, SseClient>();

function liveUsers() {
  return [...sseClients.keys()].map((userId) => {
    const user = findUserById(userId);
    return {
      id: userId,
      name: user?.name ?? userId,
      role: user?.role ?? "viewer",
    };
  });
}

function httpPayload(user: NonNullable<AuthedRequest["user"]>) {
  return { ...boardPayloadFor(user, loadTodos()), liveUsers: liveUsers() };
}

function broadcast(event: RealtimeEvent): number {
  const todos = loadTodos();
  const online = liveUsers();
  return forEachSubscriber(sseClients.values(), event, (client) => {
    const user = findUserById(client.userId);
    const board = user ? boardPayloadFor(user, todos) : { todos, summary: summarize(todos) };
    return client.res.write(`data: ${JSON.stringify({ ...board, liveUsers: online })}\n\n`);
  });
}

function parseQuery(req: express.Request): Query {
  return {
    status: (req.query.status as StatusFilter | undefined) ?? "all",
    project: (req.query.project as Project | "all" | undefined) ?? "all",
    priority: (req.query.priority as Priority | "all" | undefined) ?? "all",
    q: typeof req.query.q === "string" ? req.query.q : "",
    sort: (req.query.sort as SortKey | undefined) ?? "id",
  };
}

function readSessionToken(req: express.Request): string | undefined {
  return parseCookies(req.headers.cookie)[SESSION_COOKIE];
}

app.get("/api/health", (_req, res) => {
  res.json({
    ok: true,
    service: "desk-api",
    port: PORT,
    auth: true,
    liveSubscribers: sseClients.size,
    liveUsers: liveUsers(),
  });
});

app.get("/api/auth/accounts", (_req, res) => {
  res.json({ accounts: listDemoAccounts() });
});

app.get("/api/auth/me", (req: AuthedRequest, res) => {
  if (!req.user) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }
  res.json({ user: publicUser(req.user) });
});

app.post("/api/auth/login", (req, res) => {
  const email = String(req.body?.email ?? "");
  const password = String(req.body?.password ?? "");
  const user = authenticate(email, password);
  if (!user) {
    res.status(401).json({ error: "Invalid email or password" });
    return;
  }
  const session = createSession(user.id);
  res.setHeader("Set-Cookie", serializeCookie(SESSION_COOKIE, session.token));
  recordAudit(user, "login", `signed in as ${user.role}`);
  res.json({ user: publicUser(user) });
});

app.post("/api/auth/logout", (req: AuthedRequest, res) => {
  const token = readSessionToken(req);
  if (token) destroySession(token);
  if (req.user) recordAudit(req.user, "logout", "signed out");
  res.setHeader("Set-Cookie", serializeCookie(SESSION_COOKIE, "", { clear: true }));
  res.json({ ok: true });
});

app.get("/api/audit", requireAuth, requirePermission("audit"), (_req, res) => {
  res.json({ events: listAudit() });
});

app.get("/api/events", requireAuth, requirePermission("read"), (req: AuthedRequest, res) => {
  res.setHeader("Content-Type", "text/event-stream");
  res.setHeader("Cache-Control", "no-cache");
  res.setHeader("Connection", "keep-alive");
  res.flushHeaders();

  const client: SseClient = {
    id: nextClientId++,
    userId: req.user!.id,
    res,
  };
  sseClients.set(client.userId, client);

  const drop = () => {
    if (sseClients.get(client.userId)?.id !== client.id) return;
    sseClients.delete(client.userId);
    broadcast({ kind: "mutation", actorUserId: client.userId });
  };
  req.on("close", drop);
  res.on("close", drop);

  res.write(
    `data: ${JSON.stringify({ ...boardPayloadFor(req.user!, loadTodos()), liveUsers: liveUsers() })}\n\n`,
  );
  broadcast({ kind: "mutation", actorUserId: req.user!.id });
});

app.get("/api/todos", requireAuth, requirePermission("read"), (req: AuthedRequest, res) => {
  const query = parseQuery(req);
  const scoped = httpPayload(req.user!);
  res.json({
    todos: queryTodos(scoped.todos, query),
    all: scoped.todos,
    summary: scoped.summary,
    liveUsers: scoped.liveUsers,
    query,
  });
});

app.post("/api/todos", requireAuth, requirePermission("create"), async (req: AuthedRequest, res) => {
  try {
    const body = req.body as AddTodoInput;
    const project = (body.project ?? "Demo") as Project;
    if (!req.user) throw new Error("Unauthorized");
    if (!canAccessProject(req.user, project)) {
      throw new Error(`Forbidden: no access to project ${project}`);
    }
    const next = await applyBoardMutation((todos) => addTodo(todos, body));
    recordAudit(req.user, "create", next[next.length - 1]!.text);
    broadcast({ kind: "mutation", actorUserId: req.user.id });
    res.status(201).json(httpPayload(req.user));
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    res.status(message.startsWith("Forbidden") ? 403 : 400).json({ error: message });
  }
});

app.post("/api/todos/:id/done", requireAuth, requirePermission("complete"), async (req: AuthedRequest, res) => {
  try {
    const id = Number(req.params.id);
    let extras: number[] = [];
    await applyBoardMutation((todos) => {
      assertCanMutateTodo(req.user!, todos, id, "complete");
      let next = completeTodo(todos, id);
      next = applyMemberCompletionPolicy(req.user!, next, id);
      extras = collateralCompletions(todos, next, id);
      return next;
    });
    recordAudit(
      req.user!,
      "complete",
      extras.length ? `todo #${id} (+${extras.length} children)` : `todo #${id}`,
    );
    broadcast({ kind: "complete", actorUserId: req.user!.id });
    res.json(httpPayload(req.user!));
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    res.status(message.startsWith("Forbidden") ? 403 : 400).json({ error: message });
  }
});

app.post("/api/todos/:id/reopen", requireAuth, requirePermission("reopen"), async (req: AuthedRequest, res) => {
  try {
    const id = Number(req.params.id);
    await applyBoardMutation((todos) => {
      assertCanMutateTodo(req.user!, todos, id, "reopen");
      return reopenTodo(todos, id);
    });
    recordAudit(req.user!, "reopen", `todo #${id}`);
    broadcast({ kind: "mutation", actorUserId: req.user!.id });
    res.json(httpPayload(req.user!));
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    res.status(message.startsWith("Forbidden") ? 403 : 400).json({ error: message });
  }
});

app.patch("/api/todos/:id", requireAuth, requirePermission("update"), async (req: AuthedRequest, res) => {
  try {
    const id = Number(req.params.id);
    const body = req.body as Partial<Todo>;
    await applyBoardMutation((todos) => {
      assertCanMutateTodo(req.user!, todos, id, "update");
      return updateTodo(todos, id, body);
    });
    recordAudit(req.user!, "update", `todo #${id}`);
    broadcast({ kind: "mutation", actorUserId: req.user!.id });
    res.json(httpPayload(req.user!));
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    res.status(message.startsWith("Forbidden") ? 403 : 400).json({ error: message });
  }
});

app.delete("/api/todos/:id", requireAuth, requirePermission("delete"), async (req: AuthedRequest, res) => {
  try {
    const id = Number(req.params.id);
    await applyBoardMutation((todos) => {
      assertCanMutateTodo(req.user!, todos, id, "delete");
      return deleteTodo(todos, id);
    });
    recordAudit(req.user!, "delete", `todo #${id}`);
    broadcast({ kind: "mutation", actorUserId: req.user!.id });
    res.json(httpPayload(req.user!));
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    res.status(message.startsWith("Forbidden") ? 403 : 400).json({ error: message });
  }
});

app.post("/api/clear-completed", requireAuth, requirePermission("clear"), async (req: AuthedRequest, res) => {
  await applyBoardMutation((todos) => clearCompleted(todos));
  recordAudit(req.user!, "clear", "cleared completed");
  broadcast({ kind: "mutation", actorUserId: req.user!.id });
  res.json(httpPayload(req.user!));
});

app.post("/api/seed", requireAuth, requirePermission("seed"), async (req: AuthedRequest, res) => {
  await applyBoardMutation(() => buildDemoTodos());
  recordAudit(req.user!, "seed", "seeded demo board");
  broadcast({ kind: "seed", actorUserId: req.user!.id });
  res.json(httpPayload(req.user!));
});

app.post("/api/reset", requireAuth, requirePermission("reset"), async (req: AuthedRequest, res) => {
  await applyBoardMutation(() => []);
  recordAudit(req.user!, "reset", "reset board");
  broadcast({ kind: "seed", actorUserId: req.user!.id });
  res.json(httpPayload(req.user!));
});

app.listen(PORT, () => {
  console.log(`Desk API → http://localhost:${PORT}`);
});
