import type { NextFunction, Request, Response } from "express";
import { COOKIE_NAME, readToken, type SessionUser } from "../auth.js";

declare global {
  namespace Express {
    interface Request {
      user?: SessionUser;
    }
  }
}

export function requireUser(req: Request, res: Response, next: NextFunction) {
  const user = readToken(req.cookies?.[COOKIE_NAME]);
  if (!user) {
    res.status(401).json({ error: "Vous devez être connecté" });
    return;
  }
  req.user = user;
  next();
}

export function requireAdmin(req: Request, res: Response, next: NextFunction) {
  requireUser(req, res, () => {
    if (req.user?.role !== "ADMIN") {
      res.status(403).json({ error: "Réservé au commissaire-priseur" });
      return;
    }
    next();
  });
}
