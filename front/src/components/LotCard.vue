<script setup lang="ts">
import { clockOffset, formatPrice, formatTime, type LotSummary } from "../lots";
import LiveBadges from "./LiveBadges.vue";
import LotCountdown from "./LotCountdown.vue";
import LotPhoto from "./LotPhoto.vue";

defineProps<{ lot: LotSummary }>();
</script>

<template>
  <RouterLink :to="`/lots/${lot.id}`" class="group flex flex-col rounded-2xl">
    <div class="relative overflow-hidden rounded-2xl">
      <LotPhoto :lot="lot" class="aspect-square transition-transform duration-300 group-hover:scale-[1.03]" />
      <LiveBadges :status="lot.status" :people="lot.bidders" class="absolute top-3 left-3" />
    </div>

    <h3 class="mt-3 text-lg group-hover:underline">{{ lot.title }}</h3>
    <div class="mt-1 flex items-baseline justify-between gap-3">
      <p class="font-display text-xl font-extrabold">{{ formatPrice(lot.currentPrice) }}</p>
      <LotCountdown
        v-if="lot.status === 'OPEN' && lot.endsAt"
        :target="lot.endsAt"
        :clock-offset="clockOffset"
        class="font-semibold"
      />
      <p v-else-if="lot.status === 'SCHEDULED'" class="text-sm text-muted">Ouvre à {{ formatTime(lot.startsAt) }}</p>
      <p v-else class="truncate text-sm text-muted">
        {{ lot.winner ? `Remporté par ${lot.winner.username}` : "Non vendu" }}
      </p>
    </div>
    <p class="text-sm text-muted">{{ lot.bidCount }} {{ lot.bidCount > 1 ? "offres" : "offre" }}</p>
  </RouterLink>
</template>
