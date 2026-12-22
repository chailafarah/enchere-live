<script setup lang="ts">
import { formatPrice, formatTime, statusColors, statusLabels, type LotSummary } from "../lots";

defineProps<{ lot: LotSummary }>();
</script>

<template>
  <RouterLink :to="`/lots/${lot.id}`" class="card flex flex-col transition hover:-translate-y-1">
    <div class="flex items-center justify-between gap-2">
      <span class="badge" :class="statusColors[lot.status]">{{ statusLabels[lot.status] }}</span>
      <span class="text-sm text-muted">{{ lot.bidCount }} {{ lot.bidCount > 1 ? "offres" : "offre" }}</span>
    </div>

    <h3 class="mt-4 text-3xl">{{ lot.title }}</h3>
    <p class="mt-3 flex-1 text-sm text-muted">{{ lot.description }}</p>

    <div class="mt-6 flex flex-wrap items-end justify-between gap-3 border-t-2 border-ink pt-4">
      <div>
        <p class="text-xs font-semibold uppercase text-muted">
          {{ lot.status === "CLOSED" ? "Prix final" : "Prix actuel" }}
        </p>
        <p class="font-display text-3xl">{{ formatPrice(lot.currentPrice) }}</p>
      </div>
      <p v-if="lot.status === 'CLOSED'" class="text-sm">
        Remporté par <strong>{{ lot.winner?.username ?? "personne" }}</strong>
      </p>
      <p v-else-if="lot.status === 'SCHEDULED'" class="text-sm">Ouverture à {{ formatTime(lot.startsAt) }}</p>
      <p v-else-if="lot.endsAt" class="text-sm">Fin prévue à {{ formatTime(lot.endsAt) }}</p>
    </div>
  </RouterLink>
</template>
