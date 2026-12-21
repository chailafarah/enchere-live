import { io } from "socket.io-client";

export const socket = io({ transports: ["websocket"], autoConnect: false });

export type Ack<T = object> = ({ ok: true } & T) | { ok: false; error: string };
