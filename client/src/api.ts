import type { AddTodoInput, BoardPayload } from "./types";

async function request(path: string, options?: RequestInit): Promise<BoardPayload> {
  const res = await fetch(path, {
    headers: { "Content-Type": "application/json" },
    ...options,
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error || res.statusText);
  }
  return data as BoardPayload;
}

export const api = {
  list: () => request("/api/todos"),
  add: (input: AddTodoInput) =>
    request("/api/todos", { method: "POST", body: JSON.stringify(input) }),
  complete: (id: number) => request(`/api/todos/${id}/done`, { method: "POST" }),
  reopen: (id: number) => request(`/api/todos/${id}/reopen`, { method: "POST" }),
  remove: (id: number) => request(`/api/todos/${id}`, { method: "DELETE" }),
  seed: () => request("/api/seed", { method: "POST" }),
  reset: () => request("/api/reset", { method: "POST" }),
  clearCompleted: () => request("/api/clear-completed", { method: "POST" }),
};
