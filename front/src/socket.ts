import { io } from "socket.io-client";

export const socket = io({ transports: ["websocket"], autoConnect: false });

// Socket.io ne réagit pas seul à la perte du réseau sur localhost
window.addEventListener("offline", () => socket.io.engine?.close());

export type Ack<T = object> = ({ ok: true } & T) | { ok: false; error: string };
