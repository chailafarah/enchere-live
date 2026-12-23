type Handler = (data: unknown) => void;

let source: EventSource | null = null;
const handlers = new Map<string, Set<Handler>>();
const openHandlers = new Set<() => void>();

function listen(event: string) {
  source?.addEventListener(event, (e) => {
    const data = JSON.parse((e as MessageEvent).data);
    handlers.get(event)?.forEach((handler) => handler(data));
  });
}

export function openStream() {
  if (source) return;
  source = new EventSource("/api/stream");
  source.addEventListener("open", () => openHandlers.forEach((handler) => handler()));
  for (const event of handlers.keys()) listen(event);
}

export function closeStream() {
  source?.close();
  source = null;
}

export function onStreamEvent<T>(event: string, handler: (data: T) => void) {
  if (!handlers.has(event)) {
    handlers.set(event, new Set());
    listen(event);
  }
  handlers.get(event)!.add(handler as Handler);
}

export function onStreamOpen(handler: () => void) {
  openHandlers.add(handler);
}
