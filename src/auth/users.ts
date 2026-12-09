import type { Project } from "../todos.ts";

export type Role = "admin" | "member" | "viewer";

export type User = {
  id: string;
  email: string;
  name: string;
  role: Role;
  /** Projects this user may mutate. Empty means all (admin). */
  projects: Project[];
  password: string;
};

export type PublicUser = Omit<User, "password">;

const USERS: User[] = [
  {
    id: "u_admin",
    email: "admin@desk.dev",
    name: "Ada Admin",
    role: "admin",
    projects: [],
    password: "desk-admin",
  },
  {
    id: "u_maya",
    email: "maya@desk.dev",
    name: "Maya Member",
    role: "member",
    projects: ["Demo", "Personal"],
    password: "desk-maya",
  },
  {
    id: "u_owen",
    email: "owen@desk.dev",
    name: "Owen Ops",
    role: "member",
    projects: ["Demo", "Ops"],
    password: "desk-owen",
  },
  {
    id: "u_view",
    email: "view@desk.dev",
    name: "Vince Viewer",
    role: "viewer",
    projects: ["Demo", "Ops", "Personal"],
    password: "desk-view",
  },
];

export function listDemoAccounts(): Array<Pick<User, "email" | "name" | "role" | "password">> {
  return USERS.map(({ email, name, role, password }) => ({ email, name, role, password }));
}

export function findUserByEmail(email: string): User | undefined {
  return USERS.find((u) => u.email.toLowerCase() === email.trim().toLowerCase());
}

export function findUserById(id: string): User | undefined {
  return USERS.find((u) => u.id === id);
}

export function toPublicUser(user: User): PublicUser {
  const { password: _password, ...pub } = user;
  return pub;
}

export function authenticate(email: string, password: string): User | null {
  const user = findUserByEmail(email);
  if (!user || user.password !== password) return null;
  return user;
}
