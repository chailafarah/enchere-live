<script setup lang="ts">
import { statusColors, statusLabels, type LotStatus } from "../lots";

defineProps<{ status: LotStatus; people?: number }>();
</script>

<template>
  <span class="flex flex-wrap items-center gap-1.5">
    <span class="badge" :class="statusColors[status]">{{ statusLabels[status] }}</span>
    <span v-if="status === 'OPEN' && people !== undefined" class="badge bg-ink/75 text-white">
      <svg viewBox="0 0 24 24" class="size-3.5" fill="none" stroke="currentColor" stroke-width="2.5" aria-hidden="true">
        <circle cx="12" cy="8" r="4" />
        <path d="M4 21a8 8 0 0 1 16 0" stroke-linecap="round" />
      </svg>
      {{ people }}<span class="sr-only"> dans la salle</span>
    </span>
  </span>
</template>
