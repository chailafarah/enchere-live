import { parseCookie } from "cookie";
import type { Server as HttpServer } from "node:http";
import { Server } from "socket.io";
import { COOKIE_NAME, readToken } from "../auth.js";
import { startDashboard } from "../services/dashboard.js";
import { registerBidHandlers, startAuctionClock } from "./bids.js";
import { registerModerationHandlers } from "./moderation.js";
import { registerPrivateHandlers } from "./private.js";
import { registerRoomHandlers } from "./room.js";

export function createSocketServer(httpServer: HttpServer) {
  const io = new Server(httpServer, {
    transports: ["websocket"],
    maxHttpBufferSize: 2_000_000,
    pingInterval: 10_000,
    pingTimeout: 5_000,
  });

  io.use((socket, next) => {
    const cookies = parseCookie(socket.handshake.headers.cookie ?? "");
    const user = readToken(cookies[COOKIE_NAME]);
    if (!user) return next(new Error("Vous devez être connecté"));
    socket.data.user = user;
    next();
  });

  io.on("connection", (socket) => {
    registerRoomHandlers(io, socket);
    registerModerationHandlers(io, socket);
    registerBidHandlers(io, socket);
    registerPrivateHandlers(io, socket);
  });

  startAuctionClock(io);
  startDashboard(io);

  return io;
}
