const USERS_KEY = "oic_users";
const SESSION_KEY = "oic_session";

export interface User {
  email: string;
  password: string;
  name: string;
  createdAt: string;
}

function getUsers(): User[] {
  if (typeof window === "undefined") return [];
  try {
    return JSON.parse(localStorage.getItem(USERS_KEY) || "[]");
  } catch {
    return [];
  }
}

function saveUsers(users: User[]) {
  localStorage.setItem(USERS_KEY, JSON.stringify(users));
}

export function signup(name: string, email: string, password: string): { ok: boolean; error?: string } {
  const users = getUsers();
  if (users.find((u) => u.email.toLowerCase() === email.toLowerCase())) {
    return { ok: false, error: "An account with this email already exists." };
  }
  if (password.length < 8) {
    return { ok: false, error: "Password must be at least 8 characters." };
  }
  users.push({ email: email.toLowerCase(), password, name, createdAt: new Date().toISOString() });
  saveUsers(users);
  setSession(email);
  return { ok: true };
}

export function login(email: string, password: string): { ok: boolean; error?: string; user?: User } {
  const users = getUsers();
  const user = users.find((u) => u.email.toLowerCase() === email.toLowerCase());
  if (!user) return { ok: false, error: "No account found with this email." };
  if (user.password !== password) return { ok: false, error: "Incorrect password." };
  setSession(email);
  return { ok: true, user };
}

export function setSession(email: string) {
  // sessionStorage clears when tab/browser is closed — subscription resets each session
  sessionStorage.setItem(SESSION_KEY, email.toLowerCase());
}

export function getSession(): string | null {
  if (typeof window === "undefined") return null;
  return sessionStorage.getItem(SESSION_KEY);
}

export function clearSession() {
  sessionStorage.removeItem(SESSION_KEY);
}

export function getLoggedInUser(): User | null {
  const email = getSession();
  if (!email) return null;
  return getUsers().find((u) => u.email === email) ?? null;
}

export function hasAccount(email: string): boolean {
  return getUsers().some((u) => u.email.toLowerCase() === email.toLowerCase());
}
