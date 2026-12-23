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

export async function fetchLots(): Promise<LotSummary[]> {
  const res = await fetch("/api/lots");
  if (!res.ok) throw new Error("Impossible de charger les lots");
  return res.json();
}
