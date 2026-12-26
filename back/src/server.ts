import cookieParser from "cookie-parser";
import express from "express";
import { createServer } from "node:http";
import { prisma } from "./db.js";
import { authRouter } from "./routes/auth.js";
import { lotsRouter } from "./routes/lots.js";
import { newsRouter } from "./routes/news.js";
import { notificationsRouter } from "./routes/notifications.js";
import { createSocketServer } from "./sockets/index.js";
import { streamRouter } from "./sse/stream.js";

const app = express();
app.use(express.json());
app.use(cookieParser());

app.get("/api/health", async (_req, res) => {
  try {
    await prisma.$queryRaw`SELECT 1`;
    res.json({ ok: true, db: true });
  } catch {
    res.status(503).json({ ok: false, db: false });
  }
});

app.use("/api/auth", authRouter);
app.use("/api/lots", lotsRouter);
app.use("/api/news", newsRouter);
app.use("/api/notifications", notificationsRouter);
app.use("/api/stream", streamRouter);

const PORT = Number(process.env.PORT) || 3000;

const httpServer = createServer(app);
createSocketServer(httpServer);

httpServer.listen(PORT, () => {
  console.log(`Serveur lancé sur le port ${PORT}`);
});
