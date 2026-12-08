import express from "express";
import cors from "cors";
import { watch } from "node:fs";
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
import { loadTodos, saveTodos } from "./store.ts";
import { buildDemoTodos } from "./seed.ts";

const PORT = Number(process.env.PORT) || 3847;
const app = express();

app.use(cors());
app.use(express.json());

type SseClient = { id: number; res: express.Response };
let nextClientId = 1;
const sseClients = new Set<SseClient>();

function payload() {
  const todos = loadTodos();
  return { todos, summary: summarize(todos) };
}

function broadcast(): void {
  const body = `data: ${JSON.stringify(payload())}\n\n`;
  for (const client of sseClients) {
    client.res.write(body);
  }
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

app.get("/api/health", (_req, res) => {
  res.json({ ok: true, service: "desk-api", port: PORT });
});

app.get("/api/events", (req, res) => {
  res.setHeader("Content-Type", "text/event-stream");
  res.setHeader("Cache-Control", "no-cache");
  res.setHeader("Connection", "keep-alive");
  res.flushHeaders();
  res.write(`data: ${JSON.stringify(payload())}\n\n`);

  const client = { id: nextClientId++, res };
  sseClients.add(client);
  req.on("close", () => sseClients.delete(client));
});

app.get("/api/todos", (req, res) => {
  const query = parseQuery(req);
  const todos = loadTodos();
  res.json({
    todos: queryTodos(todos, query),
    all: todos,
    summary: summarize(todos),
    query,
  });
});

app.post("/api/todos", (req, res) => {
  try {
    const body = req.body as AddTodoInput;
    const next = addTodo(loadTodos(), body);
    saveTodos(next);
    broadcast();
    res.status(201).json(payload());
  } catch (err) {
    res.status(400).json({ error: err instanceof Error ? err.message : String(err) });
  }
});

app.post("/api/todos/:id/done", (req, res) => {
  try {
    const next = completeTodo(loadTodos(), Number(req.params.id));
    saveTodos(next);
    broadcast();
    res.json(payload());
  } catch (err) {
    res.status(400).json({ error: err instanceof Error ? err.message : String(err) });
  }
});

app.post("/api/todos/:id/reopen", (req, res) => {
  try {
    const next = reopenTodo(loadTodos(), Number(req.params.id));
    saveTodos(next);
    broadcast();
    res.json(payload());
  } catch (err) {
    res.status(400).json({ error: err instanceof Error ? err.message : String(err) });
  }
});

app.patch("/api/todos/:id", (req, res) => {
  try {
    const body = req.body as Partial<Todo>;
    const next = updateTodo(loadTodos(), Number(req.params.id), body);
    saveTodos(next);
    broadcast();
    res.json(payload());
  } catch (err) {
    res.status(400).json({ error: err instanceof Error ? err.message : String(err) });
  }
});

app.delete("/api/todos/:id", (req, res) => {
  try {
    const next = deleteTodo(loadTodos(), Number(req.params.id));
    saveTodos(next);
    broadcast();
    res.json(payload());
  } catch (err) {
    res.status(400).json({ error: err instanceof Error ? err.message : String(err) });
  }
});

app.post("/api/clear-completed", (_req, res) => {
  saveTodos(clearCompleted(loadTodos()));
  broadcast();
  res.json(payload());
});

app.post("/api/seed", (_req, res) => {
  saveTodos(buildDemoTodos());
  broadcast();
  res.json(payload());
});

app.post("/api/reset", (_req, res) => {
  saveTodos([]);
  broadcast();
  res.json(payload());
});

watch(process.cwd(), { persistent: true }, (_event, filename) => {
  if (filename === ".todos.json") broadcast();
});

app.listen(PORT, () => {
  console.log(`Desk API → http://localhost:${PORT}`);
});
