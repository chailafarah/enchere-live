import { ref } from "vue";
import type { LotStatus } from "./lots";
import { onStreamEvent } from "./stream";

export type Dashboard = {
  connectedUsers: number;
  rooms: {
    id: number;
    title: string;
    status: LotStatus;
    currentPrice: number;
    startsAt: string;
    endsAt: string | null;
    bidders: number;
    bidCount: number;
    messageCount: number;
  }[];
};

export const dashboard = ref<Dashboard | null>(null);

onStreamEvent<Dashboard>("dashboard", (data) => {
  dashboard.value = data;
});
