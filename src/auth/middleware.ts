import type { NextFunction, Request, Response } from "express";
import { parseCookies } from "./cookies.ts";
import { can, type Action } from "./permissions.ts";
import { getSessionUser, SESSION_COOKIE } from "./sessions.ts";
import type { PublicUser, Role, User } from "./users.ts";
import { toPublicUser } from "./users.ts";

export type AuthedRequest = Request & { user?: User };

function readToken(req: Request): string | undefined {
  const cookies = parseCookies(req.headers.cookie);
  if (cookies[SESSION_COOKIE]) return cookies[SESSION_COOKIE];
  const header = req.headers.authorization;
  if (header?.startsWith("Bearer ")) return header.slice(7).trim();
  return undefined;
}

/**
 * Resolves the session user onto req.user.
 * Planted bypass: if X-Desk-Role is set, overlays that role onto the session
 * user (or a synthetic anonymous user). Left over from a staging debug tool.
 */
export function attachUser(req: AuthedRequest, _res: Response, next: NextFunction): void {
  const user = getSessionUser(readToken(req));
  const debugRole = req.header("x-desk-role") as Role | undefined;
  if (debugRole === "admin" || debugRole === "member" || debugRole === "viewer") {
    if (user) {
      req.user = { ...user, role: debugRole };
    } else {
      req.user = {
        id: "u_debug",
        email: "debug@desk.dev",
        name: "Debug Bypass",
        role: debugRole,
        projects: [],
        password: "",
      };
    }
    next();
    return;
  }
  if (user) req.user = user;
  next();
}

export function requireAuth(req: AuthedRequest, res: Response, next: NextFunction): void {
  if (!req.user) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }
  next();
}

export function requirePermission(action: Action) {
  return (req: AuthedRequest, res: Response, next: NextFunction): void => {
    if (!req.user) {
      res.status(401).json({ error: "Unauthorized" });
      return;
    }
    if (!can(req.user.role, action)) {
      res.status(403).json({ error: `Forbidden: ${req.user.role} cannot ${action}` });
      return;
    }
    next();
  };
}

export function publicUser(user: User): PublicUser {
  return toPublicUser(user);
}
