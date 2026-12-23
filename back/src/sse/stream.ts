import { Router, type Response } from "express";
import { requireUser } from "../middlewares/auth.js";

const HEARTBEAT_MS = 25_000;

const clients = new Map<number, Set<Response>>();

function write(res: Response, event: string, data: unknown) {
  res.write(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`);
}

export function sendToUser(userId: number, event: string, data: unknown) {
  for (const res of clients.get(userId) ?? []) write(res, event, data);
}

export function sendToAll(event: string, data: unknown) {
  for (const set of clients.values()) for (const res of set) write(res, event, data);
}

export const streamRouter = Router();

streamRouter.get("/", requireUser, (req, res) => {
  const userId = req.user!.id;

  res.set({
    "Content-Type": "text/event-stream",
    "Cache-Control": "no-cache",
    Connection: "keep-alive",
    "X-Accel-Buffering": "no",
  });
  res.flushHeaders();
  res.write("retry: 3000\n\n");

  if (!clients.has(userId)) clients.set(userId, new Set());
  clients.get(userId)!.add(res);

  // Garde la connexion ouverte à travers Nginx, ce n'est pas du polling
  const heartbeat = setInterval(() => res.write(": ping\n\n"), HEARTBEAT_MS);

  req.on("close", () => {
    clearInterval(heartbeat);
    const set = clients.get(userId);
    set?.delete(res);
    if (set?.size === 0) clients.delete(userId);
  });
});
