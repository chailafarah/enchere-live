import bcrypt from "bcryptjs";
import { Router, type Response } from "express";
import { COOKIE_NAME, SESSION_DURATION_MS, createToken } from "../auth.js";
import { prisma } from "../db.js";
import type { User } from "../generated/prisma/client.js";
import { requireUser } from "../middlewares/auth.js";

export const authRouter = Router();

const cookieOptions = {
  httpOnly: true,
  sameSite: "lax" as const,
  secure: process.env.COOKIE_SECURE === "true",
  path: "/",
};

function openSession(res: Response, user: User) {
  const token = createToken({ id: user.id, username: user.username, role: user.role });
  res.cookie(COOKIE_NAME, token, { ...cookieOptions, maxAge: SESSION_DURATION_MS });
  res.json({ id: user.id, email: user.email, username: user.username, role: user.role });
}

authRouter.post("/register", async (req, res) => {
  const { password } = req.body ?? {};
  const username = String(req.body?.username ?? "").trim();
  const email = String(req.body?.email ?? "").trim().toLowerCase();

  if (!/^[\p{L}\d]{3,20}$/u.test(username)) {
    res.status(400).json({ error: "Pseudo : 3 à 20 lettres ou chiffres, sans espace" });
    return;
  }
  if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    res.status(400).json({ error: "Email invalide" });
    return;
  }
  // bcrypt ignore tout ce qui dépasse 72 octets
  if (typeof password !== "string" || password.length < 8 || Buffer.byteLength(password) > 72) {
    res.status(400).json({ error: "Mot de passe : entre 8 et 72 caractères" });
    return;
  }

  const taken = await prisma.user.findFirst({
    where: { OR: [{ email }, { username: { equals: username, mode: "insensitive" } }] },
  });
  if (taken) {
    res.status(409).json({ error: taken.email === email ? "Cet email est déjà utilisé" : "Ce pseudo est déjà pris" });
    return;
  }

  const passwordHash = await bcrypt.hash(password, 10);
  try {
    const user = await prisma.user.create({ data: { email, username, passwordHash } });
    openSession(res.status(201), user);
  } catch (e) {
    // Deux inscriptions identiques au même moment
    if ((e as { code?: string }).code !== "P2002") throw e;
    res.status(409).json({ error: "Cet email ou ce pseudo est déjà utilisé" });
  }
});

authRouter.post("/login", async (req, res) => {
  const { email, password } = req.body ?? {};

  if (typeof email !== "string" || typeof password !== "string" || !email || !password) {
    res.status(400).json({ error: "Email et mot de passe obligatoires" });
    return;
  }

  const user = await prisma.user.findUnique({ where: { email: email.trim().toLowerCase() } });
  const passwordOk = user ? await bcrypt.compare(password, user.passwordHash) : false;

  if (!user || !passwordOk) {
    res.status(401).json({ error: "Email ou mot de passe incorrect" });
    return;
  }

  openSession(res, user);
});

authRouter.get("/me", requireUser, async (req, res) => {
  const user = await prisma.user.findUnique({
    where: { id: req.user!.id },
    select: { id: true, email: true, username: true, role: true },
  });

  if (!user) {
    res.clearCookie(COOKIE_NAME, cookieOptions);
    res.status(401).json({ error: "Compte introuvable" });
    return;
  }

  res.json(user);
});

authRouter.post("/logout", (_req, res) => {
  res.clearCookie(COOKIE_NAME, cookieOptions);
  res.status(204).end();
});
