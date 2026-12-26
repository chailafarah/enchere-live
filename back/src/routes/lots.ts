import { Router } from "express";
import { prisma } from "../db.js";
import { requireAdmin, requireUser } from "../middlewares/auth.js";
import { MAX_AMOUNT, broadcastLotSummary, listLots } from "../services/lots.js";

const MAX_TITLE_LENGTH = 100;
const MAX_DESCRIPTION_LENGTH = 1000;
const MAX_DURATION_MINUTES = 24 * 60;

const isIntegerBetween = (value: unknown, min: number, max: number) =>
  typeof value === "number" && Number.isInteger(value) && value >= min && value <= max;

export const lotsRouter = Router();

lotsRouter.get("/", requireUser, async (_req, res) => {
  res.json(await listLots());
});

lotsRouter.post("/", requireAdmin, async (req, res) => {
  const { title, description, startPrice, durationMinutes, startsAt } = req.body ?? {};
  const cleanTitle = typeof title === "string" ? title.trim() : "";
  const cleanDescription = typeof description === "string" ? description.trim() : "";
  const now = new Date();
  const opening = startsAt ? new Date(startsAt) : now;

  let error = "";
  if (!cleanTitle || !cleanDescription) {
    error = "Le titre et la description sont obligatoires";
  } else if (cleanTitle.length > MAX_TITLE_LENGTH || cleanDescription.length > MAX_DESCRIPTION_LENGTH) {
    error = "Le titre ou la description est trop long";
  } else if (!isIntegerBetween(startPrice, 1, MAX_AMOUNT - 1)) {
    error = "Le prix de départ doit être un montant en euros, sans centimes";
  } else if (!isIntegerBetween(durationMinutes, 1, MAX_DURATION_MINUTES)) {
    error = `La durée doit être entre 1 et ${MAX_DURATION_MINUTES} minutes`;
  } else if (Number.isNaN(opening.getTime())) {
    error = "La date d'ouverture n'est pas valide";
  } else if (opening < now) {
    error = "La date d'ouverture est déjà passée";
  }

  if (error) {
    res.status(400).json({ error });
    return;
  }

  const lot = await prisma.lot.create({
    data: {
      title: cleanTitle,
      description: cleanDescription,
      startPrice,
      currentPrice: startPrice,
      durationSeconds: durationMinutes * 60,
      startsAt: opening,
    },
  });

  await broadcastLotSummary(lot.id);
  res.status(201).json({ id: lot.id });
});
