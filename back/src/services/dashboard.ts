import type { Server } from "socket.io";
import { prisma } from "../db.js";
import { connectedUserCount, onStreamsChange, sendToAdmins } from "../sse/stream.js";

const REFRESH_DELAY_MS = 200;
const STATUS_ORDER = { OPEN: 0, SCHEDULED: 1, CLOSED: 2 };

let io: Server | undefined;
let timer: NodeJS.Timeout | undefined;

function countBiddersByLot(server: Server) {
  const bidders = new Map<number, Set<number>>();
  for (const { data } of server.sockets.sockets.values()) {
    if (data.lotId === undefined || data.user.role === "ADMIN") continue;
    if (!bidders.has(data.lotId)) bidders.set(data.lotId, new Set());
    bidders.get(data.lotId)!.add(data.user.id);
  }
  return bidders;
}

export const biddersInRoom = (lotId: number) => (io ? (countBiddersByLot(io).get(lotId)?.size ?? 0) : 0);

async function getDashboard(server: Server) {
  const bidders = countBiddersByLot(server);
  const lots = await prisma.lot.findMany({
    where: { OR: [{ status: { not: "CLOSED" } }, { id: { in: [...bidders.keys()] } }] },
    orderBy: { id: "asc" },
    include: { _count: { select: { bids: true, messages: true } } },
  });

  const rooms = lots
    .map((lot) => ({
      id: lot.id,
      title: lot.title,
      status: lot.status,
      currentPrice: lot.currentPrice,
      startsAt: lot.startsAt,
      endsAt: lot.endsAt,
      bidders: bidders.get(lot.id)?.size ?? 0,
      bidCount: lot._count.bids,
      messageCount: lot._count.messages,
    }))
    .sort((a, b) => STATUS_ORDER[a.status] - STATUS_ORDER[b.status]);

  return { connectedUsers: connectedUserCount(), rooms };
}

// Regroupe les changements rapprochés en un seul envoi
export function refreshDashboard() {
  if (!io || timer) return;
  const server = io;
  timer = setTimeout(async () => {
    timer = undefined;
    try {
      sendToAdmins("dashboard", await getDashboard(server));
    } catch (error) {
      console.error(error);
    }
  }, REFRESH_DELAY_MS);
}

export function startDashboard(server: Server) {
  io = server;
  onStreamsChange(refreshDashboard);
}
