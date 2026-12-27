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
};

export type LotSummary = Lot & { bidCount: number };

export type Bid = {
  id: number;
  amount: number;
  createdAt: string;
  user: { id: number; username: string };
};

export type RoomLot = Lot & { bids: Bid[]; serverTime: string };

export const statusLabels: Record<LotStatus, string> = {
  SCHEDULED: "À venir",
  OPEN: "En cours",
  CLOSED: "Terminé",
};

export const statusColors: Record<LotStatus, string> = {
  SCHEDULED: "bg-sky",
  OPEN: "bg-orange text-white",
  CLOSED: "bg-white",
};

export const formatPrice = (value: number) => `${value.toLocaleString("fr-FR")} €`;

export const formatTime = (date: string) =>
  new Date(date).toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" });

export const lots = ref<LotSummary[]>([]);
export const lotsStatus = ref<"loading" | "ready" | "error">("loading");

export async function loadLots() {
  try {
    const res = await fetch("/api/lots");
    if (!res.ok) throw new Error();
    lots.value = await res.json();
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

onStreamOpen(loadLots);

onStreamEvent<LotSummary>("lot", (lot) => {
  lots.value = [...lots.value.filter((item) => item.id !== lot.id), lot].sort(
    (a, b) => a.startsAt.localeCompare(b.startsAt) || a.id - b.id,
  );
});
