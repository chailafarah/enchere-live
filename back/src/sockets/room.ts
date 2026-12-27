import type { Server, Socket } from "socket.io";
import type { SessionUser } from "../auth.js";
import { prisma } from "../db.js";
import { refreshDashboard } from "../services/dashboard.js";
import { getLotState } from "../services/lots.js";

export type Ack = (response: { ok: true; [key: string]: unknown } | { ok: false; error: string }) => void;

export const MAX_MESSAGE_LENGTH = 500;
const MAX_IMAGE_BYTES = 1_000_000;
export const HISTORY_SIZE = 50;
const MAX_MISSED = 500;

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
  image: true,
  createdAt: true,
  user: { select: { id: true, username: true, role: true } },
} as const;

// Le front convertit toutes les images en JPEG avant l'envoi
const isJpeg = (data: Buffer) => data[0] === 0xff && data[1] === 0xd8 && data[2] === 0xff;

export async function presentUsers(io: Server, lotId: number) {
  const sockets = await io.in(roomName(lotId)).fetchSockets();
  const users = new Map<number, SessionUser>();
  for (const s of sockets) users.set(s.data.user.id, s.data.user);
  return [...users.values()];
}

export async function broadcastPresence(io: Server, lotId: number) {
  io.to(roomName(lotId)).emit("room:presence", await presentUsers(io, lotId));
  refreshDashboard();
}

async function typingUsers(io: Server, lotId: number) {
  const sockets = await io.in(roomName(lotId)).fetchSockets();
  return sockets.filter((s) => s.data.typing).map((s) => ({ id: s.data.user.id, username: s.data.user.username }));
}

export function setTyping(socket: Socket, typing: boolean) {
  const { lotId, user } = socket.data;
  if (lotId === undefined || Boolean(socket.data.typing) === typing) return;
  socket.data.typing = typing;
  socket.to(roomName(lotId)).emit("chat:typing", { user: { id: user.id, username: user.username }, typing });
}

export function registerRoomHandlers(io: Server, socket: Socket) {
  const user: SessionUser = socket.data.user;

  async function leaveCurrentRoom() {
    const lotId: number | undefined = socket.data.lotId;
    if (lotId === undefined) return;
    setTyping(socket, false);
    socket.data.lotId = undefined;
    await socket.leave(roomName(lotId));
    await broadcastPresence(io, lotId);
  }

  socket.on("room:join", safe(async (lotId: unknown, lastMessageId: unknown, ack: Ack) => {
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

    // Après une coupure, on renvoie tous les messages manqués, même au-delà de l'historique habituel
    const missed = Number.isInteger(lastMessageId)
      ? await prisma.message.count({ where: { lotId: id, id: { gt: lastMessageId as number } } })
      : 0;

    const messages = await prisma.message.findMany({
      where: { lotId: id },
      orderBy: { id: "desc" },
      take: Math.max(HISTORY_SIZE, Math.min(missed, MAX_MISSED)),
      select: messageSelect,
    });

    ack({
      ok: true,
      lot,
      messages: messages.reverse(),
      present: await presentUsers(io, id),
      typing: await typingUsers(io, id),
    });
    socket.to(roomName(id)).emit("room:presence", await presentUsers(io, id));
    refreshDashboard();
  }));

  socket.on("room:leave", safe(leaveCurrentRoom));

  socket.on("chat:typing", (typing: unknown) => setTyping(socket, typing === true));

  socket.on("chat:send", safe(async (text: unknown, image: unknown, ack: Ack) => {
    const lotId: number | undefined = socket.data.lotId;
    if (lotId === undefined) return ack({ ok: false, error: "Rejoignez d'abord une salle" });

    const clean = typeof text === "string" ? text.trim() : "";
    if (!clean && !image) return ack({ ok: false, error: "Le message est vide" });
    if (clean.length > MAX_MESSAGE_LENGTH) {
      return ack({ ok: false, error: `${MAX_MESSAGE_LENGTH} caractères maximum` });
    }

    if (image) {
      if (!Buffer.isBuffer(image) || !isJpeg(image)) return ack({ ok: false, error: "Cette image n'est pas valide" });
      if (image.length > MAX_IMAGE_BYTES) return ack({ ok: false, error: "Cette image est trop lourde" });
    }

    const message = await prisma.message.create({
      data: { text: clean, image: image ? new Uint8Array(image as Buffer) : null, lotId, userId: user.id },
      select: messageSelect,
    });

    setTyping(socket, false);
    io.to(roomName(lotId)).emit("chat:message", message);
    refreshDashboard();
    ack({ ok: true });
  }));

  socket.on("disconnect", () => {
    setTyping(socket, false);
    const lotId: number | undefined = socket.data.lotId;
    if (lotId !== undefined) safe(broadcastPresence)(io, lotId);
  });
}
