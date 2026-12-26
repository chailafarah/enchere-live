import { Router } from "express";
import { prisma } from "../db.js";
import { requireAdmin, requireUser } from "../middlewares/auth.js";
import { sendToAll } from "../sse/stream.js";

const LIST_SIZE = 20;
const MAX_TITLE_LENGTH = 100;
const MAX_CONTENT_LENGTH = 1000;

const newsSelect = { id: true, title: true, content: true, createdAt: true } as const;

export const newsRouter = Router();

newsRouter.get("/", requireUser, async (_req, res) => {
  res.json(await prisma.news.findMany({ orderBy: { id: "desc" }, take: LIST_SIZE, select: newsSelect }));
});

newsRouter.post("/", requireAdmin, async (req, res) => {
  const { title, content } = req.body ?? {};
  const cleanTitle = typeof title === "string" ? title.trim() : "";
  const cleanContent = typeof content === "string" ? content.trim() : "";

  if (!cleanTitle || !cleanContent) {
    res.status(400).json({ error: "Le titre et le texte sont obligatoires" });
    return;
  }
  if (cleanTitle.length > MAX_TITLE_LENGTH || cleanContent.length > MAX_CONTENT_LENGTH) {
    res.status(400).json({
      error: `${MAX_TITLE_LENGTH} caractères maximum pour le titre, ${MAX_CONTENT_LENGTH} pour le texte`,
    });
    return;
  }

  const news = await prisma.news.create({
    data: { title: cleanTitle, content: cleanContent, authorId: req.user!.id },
    select: newsSelect,
  });

  sendToAll("news", news);
  res.status(201).json(news);
});
