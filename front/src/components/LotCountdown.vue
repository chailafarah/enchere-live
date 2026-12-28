<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref } from "vue";

const props = defineProps<{ target: string; clockOffset: number }>();

const now = ref(Date.now());
let timer: number | undefined;

const remaining = computed(() =>
  Math.max(0, Math.ceil((new Date(props.target).getTime() - now.value - props.clockOffset) / 1000)),
);

const label = computed(() => {
  const hours = Math.floor(remaining.value / 3600);
  const minutes = Math.floor((remaining.value % 3600) / 60);
  const parts = hours > 0 ? [hours, minutes, remaining.value % 60] : [minutes, remaining.value % 60];
  return parts.map((part) => String(part).padStart(2, "0")).join(":");
});

onMounted(() => {
  timer = window.setInterval(() => (now.value = Date.now()), 250);
});
onUnmounted(() => window.clearInterval(timer));
</script>

<template>
  <span class="tabular-nums" :class="{ 'text-live': remaining <= 30 }">{{ label }}</span>
</template>
