import { Router } from "express";
import { prisma } from "../db.js";
import { requireUser } from "../middlewares/auth.js";

const LIST_SIZE = 20;

export const notificationsRouter = Router();

notificationsRouter.use(requireUser);

notificationsRouter.get("/", async (req, res) => {
  const userId = req.user!.id;
  const [notifications, unread] = await Promise.all([
    prisma.notification.findMany({ where: { userId }, orderBy: { id: "desc" }, take: LIST_SIZE }),
    prisma.notification.count({ where: { userId, read: false } }),
  ]);
  res.json({ notifications, unread });
});

notificationsRouter.post("/read", async (req, res) => {
  await prisma.notification.updateMany({ where: { userId: req.user!.id, read: false }, data: { read: true } });
  res.status(204).end();
});
