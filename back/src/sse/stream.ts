import { Router, type Response } from "express";
import { COOKIE_NAME, readToken } from "../auth.js";

const HEARTBEAT_MS = 25_000;

const clients = new Map<number, Set<Response>>();
const visitors = new Set<Response>();
const adminStreams = new Set<Response>();
let notifyChange = () => {};

function write(res: Response, event: string, data: unknown) {
  res.write(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`);
}

export function sendToUser(userId: number, event: string, data: unknown) {
  for (const res of clients.get(userId) ?? []) write(res, event, data);
}

export function sendToAll(event: string, data: unknown) {
  for (const set of clients.values()) for (const res of set) write(res, event, data);
  for (const res of visitors) write(res, event, data);
}

export function sendToAdmins(event: string, data: unknown) {
  for (const res of adminStreams) write(res, event, data);
}

export const connectedUserCount = () => clients.size;

export function onStreamsChange(handler: () => void) {
  notifyChange = handler;
}

export const streamRouter = Router();

streamRouter.get("/", (req, res) => {
  const user = readToken(req.cookies[COOKIE_NAME]);

  res.set({
    "Content-Type": "text/event-stream",
    "Cache-Control": "no-cache",
    Connection: "keep-alive",
    "X-Accel-Buffering": "no",
  });
  res.flushHeaders();
  res.write("retry: 3000\n\n");

  if (user) {
    if (!clients.has(user.id)) clients.set(user.id, new Set());
    clients.get(user.id)!.add(res);
    if (user.role === "ADMIN") adminStreams.add(res);
    notifyChange();
  } else {
    visitors.add(res);
  }

  // Garde la connexion ouverte à travers Nginx, ce n'est pas du polling
  const heartbeat = setInterval(() => res.write(": ping\n\n"), HEARTBEAT_MS);

  req.on("close", () => {
    clearInterval(heartbeat);
    visitors.delete(res);
    if (!user) return;
    const set = clients.get(user.id);
    set?.delete(res);
    if (set?.size === 0) clients.delete(user.id);
    adminStreams.delete(res);
    notifyChange();
  });
});
