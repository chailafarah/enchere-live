import type { Server, Socket } from "socket.io";
import { prisma } from "../db.js";
import { MAX_AMOUNT, broadcastLotSummary, closeDueLots, getLotState, openDueLots, placeBid } from "../services/lots.js";
import { notify } from "../services/notifications.js";
import { roomName, safe, type Ack } from "./room.js";

const euros = (amount: number) => `${amount.toLocaleString("fr-FR")} €`;

async function broadcastLot(io: Server, lotId: number) {
  const lot = await getLotState(lotId);
  io.to(roomName(lotId)).emit("lot:updated", lot);
  await broadcastLotSummary(lotId);
  return lot;
}

export function registerBidHandlers(io: Server, socket: Socket) {
  const user = socket.data.user;

  socket.on("bid:place", safe(async (amount: unknown, ack: Ack) => {
    const lotId: number | undefined = socket.data.lotId;
    if (lotId === undefined) return ack({ ok: false, error: "Rejoignez d'abord une salle" });
    if (user.role === "ADMIN") return ack({ ok: false, error: "Le commissaire-priseur ne peut pas enchérir" });
    if (typeof amount !== "number" || !Number.isInteger(amount) || amount <= 0) {
      return ack({ ok: false, error: "Entrez un montant en euros, sans centimes" });
    }
    if (amount > MAX_AMOUNT) return ack({ ok: false, error: "Ce montant est trop élevé" });

    const before = await getLotState(lotId);
    if (before?.status === "OPEN" && before.bids[0]?.user.id === user.id) {
      return ack({ ok: false, error: "Vous êtes déjà en tête" });
    }

    if (!(await placeBid(lotId, user.id, amount))) {
      const lot = await getLotState(lotId);
      const open = lot?.status === "OPEN" && lot.endsAt && lot.endsAt > new Date();
      return ack({
        ok: false,
        error: open ? `Votre offre doit dépasser ${lot.currentPrice} €` : "La vente de ce lot n'est pas ouverte",
      });
    }

    ack({ ok: true });
    const lot = await broadcastLot(io, lotId);

    const previousLeader = lot?.bids[1]?.user;
    if (lot && previousLeader && previousLeader.id !== user.id) {
      await notify(previousLeader.id, `Vous avez été surenchéri sur « ${lot.title} » : ${euros(amount)}`);
    }
  }));
}

export function startAuctionClock(io: Server) {
  const tick = safe(async () => {
    const opened = await openDueLots();
    const closed = await closeDueLots();
    for (const lotId of [...opened, ...closed]) await broadcastLot(io, lotId);

    const won = await prisma.lot.findMany({ where: { id: { in: closed }, winnerId: { not: null } } });
    for (const lot of won) {
      await notify(lot.winnerId!, `Vous avez remporté le lot « ${lot.title} » pour ${euros(lot.currentPrice)}`);
    }
  });

  const run = async () => {
    await tick();
    setTimeout(run, 1000);
  };
  run();
}
