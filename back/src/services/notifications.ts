import { prisma } from "../db.js";
import { sendToUser } from "../sse/stream.js";

export async function notify(userId: number, text: string) {
  const notification = await prisma.notification.create({ data: { userId, text } });
  sendToUser(userId, "notification", notification);
}
