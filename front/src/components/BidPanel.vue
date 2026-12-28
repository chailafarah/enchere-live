<script setup lang="ts">
import { computed, ref, watch } from "vue";
import { currentUser } from "../auth";
import { formatPrice, formatTime, type RoomLot } from "../lots";
import { socket, type Ack } from "../socket";
import LotCountdown from "./LotCountdown.vue";

const props = defineProps<{ lot: RoomLot; connected: boolean; clockOffset: number }>();

const STEPS = [10, 20, 50];

const amount = ref<number | "">("");
const sending = ref(false);
const error = ref("");

const isAdmin = computed(() => currentUser.value?.role === "ADMIN");
const isLeading = computed(() => props.lot.bids[0]?.user.id === currentUser.value?.id);
const minimum = computed(() => props.lot.currentPrice + 1);

watch(
  () => props.connected,
  () => (sending.value = false),
);

function placeBid() {
  if (amount.value === "" || sending.value) return;
  sending.value = true;
  error.value = "";
  socket.emit("bid:place", amount.value, (res: Ack) => {
    sending.value = false;
    if (res.ok) amount.value = "";
    else error.value = res.error;
  });
}
</script>

<template>
  <section class="card">
    <div class="flex items-start justify-between gap-4">
      <div>
        <p class="text-sm text-muted">{{ lot.status === "CLOSED" ? "Prix final" : "Prix actuel" }}</p>
        <p class="font-display text-4xl font-black">{{ formatPrice(lot.currentPrice) }}</p>
      </div>
      <div v-if="lot.status !== 'CLOSED'" class="text-right">
        <p class="text-sm text-muted">{{ lot.status === "OPEN" ? "Fin dans" : "Ouvre dans" }}</p>
        <LotCountdown
          :target="lot.endsAt ?? lot.startsAt"
          :clock-offset="clockOffset"
          class="font-display text-4xl font-black"
        />
      </div>
    </div>

    <p v-if="lot.status === 'CLOSED'" class="mt-4 rounded-xl bg-soft px-4 py-3">
      <template v-if="lot.winner">Remporté par <strong>{{ lot.winner.username }}</strong></template>
      <template v-else>Ce lot n'a pas été vendu.</template>
    </p>

    <template v-if="lot.status === 'OPEN' && !isAdmin">
      <p v-if="isLeading" class="mt-5 rounded-xl bg-brand/10 px-4 py-3 font-semibold text-brand">Vous êtes en tête</p>
      <form v-else class="mt-5" @submit.prevent="placeBid">
        <label class="label" for="bid-amount">Votre offre (minimum {{ formatPrice(minimum) }})</label>
        <div class="flex gap-2">
          <input
            id="bid-amount"
            v-model.number="amount"
            class="input min-w-0"
            type="number"
            step="1"
            :min="minimum"
            :placeholder="String(lot.currentPrice + STEPS[0]!)"
            :disabled="!connected"
          />
          <button class="btn-primary" :disabled="!connected || sending || amount === ''">Enchérir</button>
        </div>
        <div class="mt-2 flex gap-2">
          <button
            v-for="step in STEPS"
            :key="step"
            type="button"
            class="btn-ghost flex-1 px-2 py-1.5"
            :disabled="!connected"
            @click="amount = lot.currentPrice + step"
          >
            +{{ step }} €
          </button>
        </div>
      </form>
      <p v-if="error" class="mt-2 text-sm font-semibold text-live" role="alert">{{ error }}</p>
    </template>

    <h2 class="mt-6 text-lg">Dernières offres</h2>
    <p v-if="!lot.bids.length" class="mt-2 text-sm text-muted">Aucune offre pour le moment.</p>
    <ul v-else class="mt-2 divide-y divide-line">
      <li
        v-for="(bid, index) in lot.bids"
        :key="bid.id"
        class="grid grid-cols-[1fr_auto_5.5rem] items-center gap-4 py-2 text-sm"
        :class="{ 'font-semibold': index === 0 }"
      >
        <span class="truncate">{{ bid.user.username }}</span>
        <span class="font-normal text-muted">{{ formatTime(bid.createdAt) }}</span>
        <span class="text-right tabular-nums">{{ formatPrice(bid.amount) }}</span>
      </li>
    </ul>
  </section>
</template>
