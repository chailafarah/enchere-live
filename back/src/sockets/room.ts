import type { Server, Socket } from "socket.io";
import type { SessionUser } from "../auth.js";
import { prisma } from "../db.js";
import { refreshDashboard } from "../services/dashboard.js";
import { getLotState } from "../services/lots.js";

export type Ack = (response: { ok: true; [key: string]: unknown } | { ok: false; error: string }) => void;

const MAX_MESSAGE_LENGTH = 500;
const HISTORY_SIZE = 50;

export const roomName = (lotId: number) => `lot:${lotId}`;

export function safe<A extends unknown[]>(handler: (...args: A) => Promise<void>) {
  return async (...args: A) => {
    try {
      await handler(...args);
    } catch (error) {
      console.error(error);
      const ack = args.at(-1);
      if (typeof ack === "function") ack({ ok: false, error: "Erreur du serveur, réessayez" });
    }
  };
}

const messageSelect = {
  id: true,
  text: true,
  createdAt: true,
  user: { select: { id: true, username: true, role: true } },
} as const;

async function presentUsers(io: Server, lotId: number) {
  const sockets = await io.in(roomName(lotId)).fetchSockets();
  const users = new Map<number, SessionUser>();
  for (const s of sockets) users.set(s.data.user.id, s.data.user);
  return [...users.values()];
}

export async function broadcastPresence(io: Server, lotId: number) {
  io.to(roomName(lotId)).emit("room:presence", await presentUsers(io, lotId));
  refreshDashboard();
}

export function registerRoomHandlers(io: Server, socket: Socket) {
  const user: SessionUser = socket.data.user;

  async function leaveCurrentRoom() {
    const lotId: number | undefined = socket.data.lotId;
    if (lotId === undefined) return;
    socket.data.lotId = undefined;
    await socket.leave(roomName(lotId));
    await broadcastPresence(io, lotId);
  }

  socket.on("room:join", safe(async (lotId: unknown, ack: Ack) => {
    const id = Number(lotId);
    const lot = Number.isInteger(id) ? await getLotState(id) : null;

    if (!lot) return ack({ ok: false, error: "Ce lot n'existe pas" });

    const banned = await prisma.ban.findUnique({ where: { lotId_userId: { lotId: id, userId: user.id } } });
    if (banned) return ack({ ok: false, error: "Vous avez été exclu de cette salle" });

    if (socket.data.lotId !== id) {
      await leaveCurrentRoom();
      await socket.join(roomName(id));
      socket.data.lotId = id;
    }

    const messages = await prisma.message.findMany({
      where: { lotId: id },
      orderBy: { id: "desc" },
      take: HISTORY_SIZE,
      select: messageSelect,
    });

    ack({ ok: true, lot, messages: messages.reverse(), present: await presentUsers(io, id) });
    socket.to(roomName(id)).emit("room:presence", await presentUsers(io, id));
    refreshDashboard();
  }));

  socket.on("room:leave", safe(leaveCurrentRoom));

  socket.on("chat:send", safe(async (text: unknown, ack: Ack) => {
    const lotId: number | undefined = socket.data.lotId;
    if (lotId === undefined) return ack({ ok: false, error: "Rejoignez d'abord une salle" });

    const clean = typeof text === "string" ? text.trim() : "";
    if (!clean) return ack({ ok: false, error: "Le message est vide" });
    if (clean.length > MAX_MESSAGE_LENGTH) {
      return ack({ ok: false, error: `${MAX_MESSAGE_LENGTH} caractères maximum` });
    }

    const message = await prisma.message.create({
      data: { text: clean, lotId, userId: user.id },
      select: messageSelect,
    });

    io.to(roomName(lotId)).emit("chat:message", message);
    refreshDashboard();
    ack({ ok: true });
  }));

  socket.on("disconnect", () => {
    const lotId: number | undefined = socket.data.lotId;
    if (lotId !== undefined) safe(broadcastPresence)(io, lotId);
  });
}
