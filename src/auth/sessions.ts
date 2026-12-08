import { randomBytes } from "node:crypto";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { findUserById, type User } from "./users.ts";

export type Session = {
  token: string;
  userId: string;
  createdAt: string;
  expiresAt: string;
};

const STORE = resolve(process.cwd(), ".sessions.json");
const TTL_MS = 1000 * 60 * 60 * 12;

function load(): Session[] {
  if (!existsSync(STORE)) return [];
  const raw = readFileSync(STORE, "utf8");
  if (!raw.trim()) return [];
  return JSON.parse(raw) as Session[];
}

function save(sessions: Session[]): void {
  writeFileSync(STORE, JSON.stringify(sessions, null, 2) + "\n", "utf8");
}

function prune(sessions: Session[], now = Date.now()): Session[] {
  return sessions.filter((s) => Date.parse(s.expiresAt) > now);
}

export function createSession(userId: string): Session {
  const now = Date.now();
  const session: Session = {
    token: randomBytes(24).toString("hex"),
    userId,
    createdAt: new Date(now).toISOString(),
    expiresAt: new Date(now + TTL_MS).toISOString(),
  };
  const next = prune(load());
  next.push(session);
  save(next);
  return session;
}

export function destroySession(token: string): void {
  save(prune(load()).filter((s) => s.token !== token));
}

export function getSessionUser(token: string | undefined): User | null {
  if (!token) return null;
  const sessions = prune(load());
  save(sessions);
  const session = sessions.find((s) => s.token === token);
  if (!session) return null;
  return findUserById(session.userId) ?? null;
}

export const SESSION_COOKIE = "desk_session";
