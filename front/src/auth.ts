import { ref } from "vue";
import { socket } from "./socket";
import { closeStream } from "./stream";

export type User = {
  id: number;
  email: string;
  username: string;
  role: "USER" | "ADMIN";
};

export const currentUser = ref<User | null>(null);
let loaded = false;

export async function loadUser(): Promise<User | null> {
  if (loaded) return currentUser.value;
  try {
    const res = await fetch("/api/auth/me");
    currentUser.value = res.ok ? await res.json() : null;
  } catch {
    currentUser.value = null;
  }
  loaded = true;
  return currentUser.value;
}

async function openSession(path: string, body: object): Promise<User> {
  const res = await fetch(`/api/auth/${path}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error ?? "Connexion impossible");
  currentUser.value = data;
  loaded = true;
  return data;
}

export const login = (email: string, password: string) => openSession("login", { email, password });

export const register = (username: string, email: string, password: string) =>
  openSession("register", { username, email, password });

export async function logout(): Promise<void> {
  await fetch("/api/auth/logout", { method: "POST" });
  socket.disconnect();
  closeStream();
  currentUser.value = null;
}
