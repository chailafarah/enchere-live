import { prisma } from "../db.js";
import { sendToAll } from "../sse/stream.js";
import { biddersInRoom, refreshDashboard } from "./dashboard.js";

export const MAX_AMOUNT = 1_000_000;

const EXTENSION_MS = 30_000;
const LAST_BIDS = 5;

export async function listLots(lotId?: number) {
  const lots = await prisma.lot.findMany({
    where: { id: lotId },
    orderBy: [{ startsAt: "asc" }, { id: "asc" }],
    include: {
      winner: { select: { username: true } },
      _count: { select: { bids: true } },
      photo: { select: { lotId: true } },
    },
  });
  const serverTime = new Date();
  return lots.map(({ _count, photo, ...lot }) => ({
    ...lot,
    bidCount: _count.bids,
    bidders: biddersInRoom(lot.id),
    hasPhoto: photo !== null,
    serverTime,
  }));
}

export async function broadcastLotSummary(lotId: number) {
  const [lot] = await listLots(lotId);
  if (lot) sendToAll("lot", lot);
  refreshDashboard();
}

export async function getLotState(lotId: number) {
  const lot = await prisma.lot.findUnique({
    where: { id: lotId },
    include: {
      winner: { select: { username: true } },
      photo: { select: { lotId: true } },
      bids: {
        orderBy: { amount: "desc" },
        take: LAST_BIDS,
        select: { id: true, amount: true, createdAt: true, user: { select: { id: true, username: true } } },
      },
    },
  });
  if (!lot) return null;
  const { photo, ...state } = lot;
  return { ...state, hasPhoto: photo !== null, serverTime: new Date() };
}

export async function placeBid(lotId: number, userId: number, amount: number): Promise<boolean> {
  return prisma.$transaction(async (tx) => {
    const now = new Date();

    // La condition est vérifiée par la base : deux offres simultanées ne peuvent pas passer au même prix
    const { count } = await tx.lot.updateMany({
      where: { id: lotId, status: "OPEN", endsAt: { gt: now }, currentPrice: { lt: amount } },
      data: { currentPrice: amount },
    });
    if (count === 0) return false;

    await tx.bid.create({ data: { lotId, userId, amount } });

    const { endsAt } = await tx.lot.findUniqueOrThrow({ where: { id: lotId }, select: { endsAt: true } });
    if (endsAt && endsAt.getTime() - now.getTime() <= EXTENSION_MS) {
      await tx.lot.update({
        where: { id: lotId },
        data: { endsAt: new Date(endsAt.getTime() + EXTENSION_MS) },
      });
    }
    return true;
  });
}

export async function openDueLots(): Promise<number[]> {
  const now = new Date();
  const lots = await prisma.lot.findMany({ where: { status: "SCHEDULED", startsAt: { lte: now } } });

  for (const lot of lots) {
    await prisma.lot.update({
      where: { id: lot.id },
      data: { status: "OPEN", endsAt: new Date(now.getTime() + lot.durationSeconds * 1000) },
    });
  }
  return lots.map((lot) => lot.id);
}

export async function closeDueLots(): Promise<number[]> {
  const now = new Date();
  const lots = await prisma.lot.findMany({
    where: { status: "OPEN", endsAt: { lte: now } },
    include: { bids: { orderBy: { amount: "desc" }, take: 1 } },
  });

  const closed: number[] = [];
  for (const lot of lots) {
    const { count } = await prisma.lot.updateMany({
      where: { id: lot.id, status: "OPEN", endsAt: { lte: now } },
      data: { status: "CLOSED", winnerId: lot.bids[0]?.userId ?? null },
    });
    if (count > 0) closed.push(lot.id);
  }
  return closed;
}
