import jwt from "jsonwebtoken";
import type { Role } from "./generated/prisma/client.js";

export const COOKIE_NAME = "token";
export const SESSION_DURATION_MS = 7 * 24 * 60 * 60 * 1000;

export type SessionUser = {
  id: number;
  username: string;
  role: Role;
};

const secret = process.env.JWT_SECRET ?? "";

if (!secret) {
  throw new Error("JWT_SECRET manquant dans les variables d'environnement");
}

export function createToken(user: SessionUser): string {
  return jwt.sign({ username: user.username, role: user.role }, secret, {
    subject: String(user.id),
    expiresIn: SESSION_DURATION_MS / 1000,
  });
}

export function readToken(token: string | undefined): SessionUser | null {
  if (!token) return null;
  try {
    const payload = jwt.verify(token, secret) as jwt.JwtPayload;
    return { id: Number(payload.sub), username: payload.username, role: payload.role };
  } catch {
    return null;
  }
}
