const RETRY_MS = 3000;

type Handler = (data: unknown) => void;

let source: EventSource | null = null;
let retryTimer: ReturnType<typeof setTimeout> | undefined;
const handlers = new Map<string, Set<Handler>>();
const openHandlers = new Set<() => void>();

function listen(event: string) {
  source?.addEventListener(event, (e) => {
    const data = JSON.parse((e as MessageEvent).data);
    handlers.get(event)?.forEach((handler) => handler(data));
  });
}

// Le navigateur se reconnecte seul, sauf si le serveur a répondu par une erreur
function onError() {
  if (source?.readyState !== EventSource.CLOSED) return;
  source = null;
  retryTimer = setTimeout(openStream, RETRY_MS);
}

export function openStream() {
  clearTimeout(retryTimer);
  if (source) return;
  source = new EventSource("/api/stream");
  source.addEventListener("open", () => openHandlers.forEach((handler) => handler()));
  source.addEventListener("error", onError);
  for (const event of handlers.keys()) listen(event);
}

export function closeStream() {
  clearTimeout(retryTimer);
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
