import { ref } from "vue";
import { onStreamEvent, onStreamOpen } from "./stream";

export type LotStatus = "SCHEDULED" | "OPEN" | "CLOSED";

export type Lot = {
  id: number;
  title: string;
  description: string;
  currentPrice: number;
  status: LotStatus;
  startsAt: string;
  endsAt: string | null;
  winner: { username: string } | null;
  hasPhoto: boolean;
  serverTime: string;
};

export type LotSummary = Lot & { bidCount: number; bidders: number };

export type Bid = {
  id: number;
  amount: number;
  createdAt: string;
  user: { id: number; username: string };
};

export type RoomLot = Lot & { bids: Bid[] };

export const statusLabels: Record<LotStatus, string> = {
  SCHEDULED: "À venir",
  OPEN: "En direct",
  CLOSED: "Terminé",
};

export const statusColors: Record<LotStatus, string> = {
  SCHEDULED: "bg-white text-ink ring-1 ring-line",
  OPEN: "bg-live text-white",
  CLOSED: "bg-ink text-white",
};

export const formatPrice = (value: number) => `${value.toLocaleString("fr-FR")} €`;

export const formatTime = (date: string) =>
  new Date(date).toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" });

export const photoUrl = (lotId: number) => `/api/lots/${lotId}/photo`;

// Écart entre l'horloge du serveur et celle du navigateur, pour les comptes à rebours
export const offsetFrom = (serverTime: string) => new Date(serverTime).getTime() - Date.now();

export const clockOffset = ref(0);
export const lots = ref<LotSummary[]>([]);
export const lotsStatus = ref<"loading" | "ready" | "error">("loading");

export async function loadLots() {
  try {
    const res = await fetch("/api/lots");
    if (!res.ok) throw new Error();
    lots.value = await res.json();
    if (lots.value[0]) clockOffset.value = offsetFrom(lots.value[0].serverTime);
    lotsStatus.value = "ready";
  } catch {
    lotsStatus.value = "error";
  }
}

export type NewLot = {
  title: string;
  description: string;
  startPrice: number;
  durationMinutes: number;
  startsAt: string | null;
};

export async function createLot(lot: NewLot): Promise<number> {
  const res = await fetch("/api/lots", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(lot),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error ?? "Création impossible");
  return data.id;
}

export async function uploadLotPhoto(lotId: number, photo: Blob) {
  const res = await fetch(photoUrl(lotId), {
    method: "PUT",
    headers: { "Content-Type": "image/jpeg" },
    body: photo,
  });
  if (!res.ok) throw new Error("Le lot est créé, mais sa photo n'a pas pu être envoyée");
}

onStreamOpen(loadLots);

onStreamEvent<LotSummary>("lot", (lot) => {
  clockOffset.value = offsetFrom(lot.serverTime);
  lots.value = [...lots.value.filter((item) => item.id !== lot.id), lot].sort(
    (a, b) => a.startsAt.localeCompare(b.startsAt) || a.id - b.id,
  );
});
