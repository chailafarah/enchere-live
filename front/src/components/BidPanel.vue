<script setup lang="ts">
import { computed, ref, watch } from "vue";
import { currentUser } from "../auth";
import { formatPrice, formatTime, type RoomLot } from "../lots";
import { socket, type Ack } from "../socket";

const props = defineProps<{ lot: RoomLot; connected: boolean }>();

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
  <div class="card">
    <h2 class="text-2xl">Offres</h2>

    <template v-if="lot.status === 'OPEN' && !isAdmin">
      <p v-if="isLeading" class="mt-4 font-semibold">Vous êtes en tête avec {{ formatPrice(lot.currentPrice) }}.</p>
      <form v-else class="mt-4" @submit.prevent="placeBid">
        <label class="label" for="bid-amount">Votre offre en euros (minimum {{ formatPrice(minimum) }})</label>
        <div class="flex gap-2">
          <input
            id="bid-amount"
            v-model.number="amount"
            class="input"
            type="number"
            step="1"
            :min="minimum"
            :placeholder="String(lot.currentPrice + 10)"
            :disabled="!connected"
          />
          <button class="btn-primary" :disabled="!connected || sending || amount === ''">Enchérir</button>
        </div>
      </form>
      <p v-if="error" class="mt-2 text-sm font-semibold text-orange">{{ error }}</p>
    </template>

    <p v-if="!lot.bids.length" class="mt-4 text-sm text-muted">Aucune offre pour le moment.</p>
    <ul v-else class="mt-4 divide-y-2 divide-ink/10">
      <li v-for="(bid, index) in lot.bids" :key="bid.id" class="flex items-center justify-between py-2 text-sm">
        <span :class="{ 'font-semibold': index === 0 }">{{ bid.user.username }}</span>
        <span class="text-muted">{{ formatTime(bid.createdAt) }}</span>
        <span :class="{ 'font-semibold': index === 0 }">{{ formatPrice(bid.amount) }}</span>
      </li>
    </ul>
  </div>
</template>
