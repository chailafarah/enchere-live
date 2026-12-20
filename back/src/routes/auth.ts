import bcrypt from "bcryptjs";
import { Router } from "express";
import { COOKIE_NAME, SESSION_DURATION_MS, createToken } from "../auth.js";
import { prisma } from "../db.js";
import { requireUser } from "../middlewares/auth.js";

export const authRouter = Router();

const cookieOptions = {
  httpOnly: true,
  sameSite: "lax" as const,
  secure: process.env.COOKIE_SECURE === "true",
  path: "/",
};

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

  const token = createToken({ id: user.id, username: user.username, role: user.role });
  res.cookie(COOKIE_NAME, token, { ...cookieOptions, maxAge: SESSION_DURATION_MS });
  res.json({ id: user.id, email: user.email, username: user.username, role: user.role });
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
