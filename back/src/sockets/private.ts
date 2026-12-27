import type { Server, Socket } from "socket.io";
import type { SessionUser } from "../auth.js";
import { prisma } from "../db.js";
import { HISTORY_SIZE, MAX_MESSAGE_LENGTH, presentUsers, safe, type Ack } from "./room.js";

const userRoom = (userId: number) => `user:${userId}`;

const privateSelect = {
  id: true,
  text: true,
  createdAt: true,
  sender: { select: { id: true, username: true } },
  recipient: { select: { id: true, username: true } },
} as const;

export function registerPrivateHandlers(io: Server, socket: Socket) {
  const user: SessionUser = socket.data.user;

  // Regroupe tous les onglets de la même personne
  socket.join(userRoom(user.id));

  socket.on("private:send", safe(async (recipientId: unknown, text: unknown, ack: Ack) => {
    const lotId: number | undefined = socket.data.lotId;
    if (lotId === undefined) return ack({ ok: false, error: "Rejoignez d'abord une salle" });
    if (recipientId === user.id) return ack({ ok: false, error: "Vous ne pouvez pas vous écrire à vous-même" });

    const recipient = (await presentUsers(io, lotId)).find((present) => present.id === recipientId);
    if (!recipient) return ack({ ok: false, error: "Cette personne n'est plus dans la salle" });

    const clean = typeof text === "string" ? text.trim() : "";
    if (!clean) return ack({ ok: false, error: "Le message est vide" });
    if (clean.length > MAX_MESSAGE_LENGTH) {
      return ack({ ok: false, error: `${MAX_MESSAGE_LENGTH} caractères maximum` });
    }

    const message = await prisma.privateMessage.create({
      data: { text: clean, senderId: user.id, recipientId: recipient.id },
      select: privateSelect,
    });

    io.to([userRoom(recipient.id), userRoom(user.id)]).emit("private:message", message);
    ack({ ok: true });
  }));

  socket.on("private:history", safe(async (otherId: unknown, ack: Ack) => {
    if (!Number.isInteger(otherId)) return ack({ ok: false, error: "Cette personne n'existe pas" });
    const other = otherId as number;

    const messages = await prisma.privateMessage.findMany({
      where: {
        OR: [
          { senderId: user.id, recipientId: other },
          { senderId: other, recipientId: user.id },
        ],
      },
      orderBy: { id: "desc" },
      take: HISTORY_SIZE,
      select: privateSelect,
    });
    ack({ ok: true, messages: messages.reverse() });
  }));
}
