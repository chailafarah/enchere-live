<script setup lang="ts">
import { photoUrl } from "../lots";

defineProps<{ lot: { id: number; title: string; hasPhoto: boolean } }>();
</script>

<template>
  <div class="flex items-center justify-center overflow-hidden bg-soft">
    <img v-if="lot.hasPhoto" :src="photoUrl(lot.id)" :alt="lot.title" class="size-full object-cover" />
    <svg v-else viewBox="0 0 24 24" class="size-14 text-[#b4b4bd]" fill="none" stroke="currentColor" aria-hidden="true">
      <rect x="3" y="4" width="18" height="16" rx="2" />
      <circle cx="8.5" cy="9.5" r="1.5" />
      <path d="m4 18 5-5 4 4 3-3 4 4" stroke-linejoin="round" />
    </svg>
  </div>
</template>
