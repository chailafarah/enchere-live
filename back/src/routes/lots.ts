import { Router } from "express";
import { prisma } from "../db.js";
import { requireUser } from "../middlewares/auth.js";

export const lotsRouter = Router();

lotsRouter.get("/", requireUser, async (_req, res) => {
  const lots = await prisma.lot.findMany({
    orderBy: [{ startsAt: "asc" }, { id: "asc" }],
    include: {
      winner: { select: { username: true } },
      _count: { select: { bids: true } },
    },
  });

  res.json(lots.map(({ _count, ...lot }) => ({ ...lot, bidCount: _count.bids })));
});
