import type { Server, Socket } from "socket.io";
import { closeDueLots, getLotState, openDueLots, placeBid } from "../services/lots.js";
import { roomName, safe, type Ack } from "./room.js";

const MAX_AMOUNT = 1_000_000;

async function broadcastLot(io: Server, lotId: number) {
  io.to(roomName(lotId)).emit("lot:updated", await getLotState(lotId));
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
    await broadcastLot(io, lotId);
  }));
}

export function startAuctionClock(io: Server) {
  const tick = safe(async () => {
    const changed = [...(await openDueLots()), ...(await closeDueLots())];
    for (const lotId of changed) await broadcastLot(io, lotId);
  });

  const run = async () => {
    await tick();
    setTimeout(run, 1000);
  };
  run();
}
