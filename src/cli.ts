#!/usr/bin/env node
import {
  addTodo,
  clearCompleted,
  completeTodo,
  deleteTodo,
  formatTodo,
  listTodos,
  reopenTodo,
  type Priority,
  type Project,
} from "./todos.ts";
import { queryTodos, summarize, type SortKey, type StatusFilter } from "./query.ts";
import { loadTodos, saveTodos } from "./store.ts";
import { buildDemoTodos } from "./seed.ts";

function usage(): never {
  console.log(`Usage:
  npm run todo -- add <text> [--priority high|medium|low] [--project Demo|Ops|Personal] [--due YYYY-MM-DD]
  npm run todo -- list [--status all|open|done|overdue] [--project Demo|Ops|Personal] [--sort id|due|priority|project]
  npm run todo -- done <id>
  npm run todo -- reopen <id>
  npm run todo -- delete <id>
  npm run todo -- clear
  npm run todo -- seed
  npm run todo -- summary`);
  process.exit(1);
}

function takeFlag(args: string[], name: string): string | undefined {
  const index = args.indexOf(name);
  if (index === -1) return undefined;
  const value = args[index + 1];
  if (!value || value.startsWith("--")) {
    throw new Error(`Missing value for ${name}`);
  }
  args.splice(index, 2);
  return value;
}

function parsePriority(value: string | undefined): Priority | undefined {
  if (!value) return undefined;
  if (value === "high" || value === "medium" || value === "low") return value;
  throw new Error(`Invalid priority: ${value}`);
}

function parseProject(value: string | undefined): Project | undefined {
  if (!value) return undefined;
  if (value === "Demo" || value === "Ops" || value === "Personal") return value;
  throw new Error(`Invalid project: ${value}`);
}

function main(argv: string[]): void {
  const [command, ...rest] = argv;
  if (!command) usage();

  const todos = loadTodos();

  switch (command) {
    case "add": {
      const args = [...rest];
      const priority = parsePriority(takeFlag(args, "--priority"));
      const project = parseProject(takeFlag(args, "--project"));
      const due = takeFlag(args, "--due") ?? null;
      const text = args.join(" ").trim();
      if (!text) usage();
      const next = addTodo(todos, { text, priority, project, due });
      saveTodos(next);
      console.log(`Added ${formatTodo(next[next.length - 1]!)}`);
      return;
    }
    case "list": {
      const args = [...rest];
      const status = (takeFlag(args, "--status") as StatusFilter | undefined) ?? "all";
      const project = (takeFlag(args, "--project") as Project | "all" | undefined) ?? "all";
      const sort = (takeFlag(args, "--sort") as SortKey | undefined) ?? "id";
      const listed = queryTodos(todos, { status, project, sort });
      if (listed.length === 0) {
        console.log("(no todos)");
        return;
      }
      for (const todo of listed) {
        console.log(formatTodo(todo));
      }
      return;
    }
    case "done": {
      const raw = rest[0];
      if (raw === undefined || rest.length !== 1) usage();
      const id = Number(raw);
      if (!Number.isInteger(id)) throw new Error(`Invalid todo id: ${raw}`);
      const before = new Map(todos.map((t) => [t.id, t.done]));
      const next = completeTodo(todos, id);
      saveTodos(next);
      const completed = next.find((t) => t.done && before.get(t.id) === false);
      if (!completed) throw new Error(`No todo with id ${id}`);
      console.log(`Completed ${formatTodo(completed)}`);
      return;
    }
    case "reopen": {
      const raw = rest[0];
      if (raw === undefined || rest.length !== 1) usage();
      const id = Number(raw);
      if (!Number.isInteger(id)) throw new Error(`Invalid todo id: ${raw}`);
      const next = reopenTodo(todos, id);
      saveTodos(next);
      console.log(`Reopened ${formatTodo(next.find((t) => t.id === id)!)}`);
      return;
    }
    case "delete": {
      const raw = rest[0];
      if (raw === undefined || rest.length !== 1) usage();
      const id = Number(raw);
      if (!Number.isInteger(id)) throw new Error(`Invalid todo id: ${raw}`);
      const victim = listTodos(todos)[id];
      const next = deleteTodo(todos, id);
      saveTodos(next);
      console.log(`Deleted ${victim ? formatTodo(victim) : `#${id}`}`);
      return;
    }
    case "clear": {
      const next = clearCompleted(todos);
      saveTodos(next);
      console.log(`Cleared completed. ${next.length} left.`);
      return;
    }
    case "seed": {
      const next = buildDemoTodos();
      saveTodos(next);
      for (const todo of next) console.log(formatTodo(todo));
      return;
    }
    case "summary": {
      const stats = summarize(todos);
      console.log(
        `${stats.open} open · ${stats.overdue} overdue · ${stats.highOpen} high · ${stats.done} done · ${stats.total} total`,
      );
      return;
    }
    default:
      usage();
  }
}

try {
  main(process.argv.slice(2));
} catch (err) {
  const message = err instanceof Error ? err.message : String(err);
  console.error(message);
  process.exit(1);
}
