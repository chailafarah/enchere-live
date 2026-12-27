import type { Server, Socket } from "socket.io";
import { prisma } from "../db.js";
import { refreshDashboard } from "../services/dashboard.js";
import { broadcastPresence, roomName, safe, setTyping, type Ack } from "./room.js";

export function registerModerationHandlers(io: Server, socket: Socket) {
  if (socket.data.user.role !== "ADMIN") return;

  socket.on("room:ban", safe(async (userId: unknown, ack: Ack) => {
    const lotId: number | undefined = socket.data.lotId;
    if (lotId === undefined) return ack({ ok: false, error: "Rejoignez d'abord une salle" });

    const target = Number.isInteger(userId)
      ? await prisma.user.findUnique({ where: { id: userId as number } })
      : null;
    if (!target) return ack({ ok: false, error: "Cette personne n'existe pas" });
    if (target.role === "ADMIN") return ack({ ok: false, error: "Impossible d'exclure un commissaire-priseur" });

    await prisma.ban.upsert({
      where: { lotId_userId: { lotId, userId: target.id } },
      create: { lotId, userId: target.id },
      update: {},
    });

    // La personne peut avoir plusieurs onglets ouverts sur la salle
    for (const other of io.sockets.sockets.values()) {
      if (other.data.user.id !== target.id || other.data.lotId !== lotId) continue;
      setTyping(other, false);
      other.data.lotId = undefined;
      await other.leave(roomName(lotId));
      other.emit("room:banned");
    }

    await broadcastPresence(io, lotId);
    ack({ ok: true });
  }));

  socket.on("chat:delete", safe(async (messageId: unknown, ack: Ack) => {
    const lotId: number | undefined = socket.data.lotId;
    if (lotId === undefined) return ack({ ok: false, error: "Rejoignez d'abord une salle" });
    if (!Number.isInteger(messageId)) return ack({ ok: false, error: "Ce message n'existe pas" });

    const { count } = await prisma.message.deleteMany({ where: { id: messageId as number, lotId } });
    if (count === 0) return ack({ ok: false, error: "Ce message n'existe pas" });

    io.to(roomName(lotId)).emit("chat:deleted", messageId);
    refreshDashboard();
    ack({ ok: true });
  }));
}
