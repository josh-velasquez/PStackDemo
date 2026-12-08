import type { AddTodoInput, AuditEvent, BoardPayload, DemoAccount, PublicUser } from "./types";

async function request<T>(path: string, options?: RequestInit): Promise<T> {
  const res = await fetch(path, {
    credentials: "include",
    headers: { "Content-Type": "application/json" },
    ...options,
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error || res.statusText);
  }
  return data as T;
}

export const api = {
  me: () => request<{ user: PublicUser }>("/api/auth/me"),
  accounts: () => request<{ accounts: DemoAccount[] }>("/api/auth/accounts"),
  login: (email: string, password: string) =>
    request<{ user: PublicUser }>("/api/auth/login", {
      method: "POST",
      body: JSON.stringify({ email, password }),
    }),
  logout: () => request<{ ok: boolean }>("/api/auth/logout", { method: "POST" }),
  audit: () => request<{ events: AuditEvent[] }>("/api/audit"),
  list: () => request<BoardPayload>("/api/todos"),
  add: (input: AddTodoInput) =>
    request<BoardPayload>("/api/todos", { method: "POST", body: JSON.stringify(input) }),
  complete: (id: number) => request<BoardPayload>(`/api/todos/${id}/done`, { method: "POST" }),
  reopen: (id: number) => request<BoardPayload>(`/api/todos/${id}/reopen`, { method: "POST" }),
  remove: (id: number) => request<BoardPayload>(`/api/todos/${id}`, { method: "DELETE" }),
  seed: () => request<BoardPayload>("/api/seed", { method: "POST" }),
  reset: () => request<BoardPayload>("/api/reset", { method: "POST" }),
  clearCompleted: () => request<BoardPayload>("/api/clear-completed", { method: "POST" }),
};
