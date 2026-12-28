<script setup lang="ts">
import { onMounted, onUnmounted, ref } from "vue";
import { formatTime } from "../lots";
import { markAllRead, notifications, toasts, unread } from "../notifications";

const open = ref(false);
const root = ref<HTMLElement | null>(null);

function toggle() {
  open.value = !open.value;
  if (open.value) markAllRead();
}

function closeOnOutsideClick(event: MouseEvent) {
  if (open.value && !root.value?.contains(event.target as Node)) open.value = false;
}

onMounted(() => document.addEventListener("click", closeOnOutsideClick));
onUnmounted(() => document.removeEventListener("click", closeOnOutsideClick));
</script>

<template>
  <div ref="root" class="relative">
    <button
      class="relative flex size-10 items-center justify-center rounded-full border border-line bg-white hover:bg-soft"
      :aria-label="`Notifications (${unread} non lues)`"
      @click="toggle"
    >
      <svg viewBox="0 0 24 24" class="size-5" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
        <path d="M6 8a6 6 0 1 1 12 0c0 7 3 8 3 8H3s3-1 3-8" stroke-linejoin="round" />
        <path d="M10.3 20a2 2 0 0 0 3.4 0" stroke-linecap="round" />
      </svg>
      <span
        v-if="unread"
        class="absolute -top-1.5 -right-1.5 flex min-w-5 items-center justify-center rounded-full bg-live px-1 text-[11px] font-bold text-white"
      >
        {{ unread > 9 ? "9+" : unread }}
      </span>
    </button>

    <div v-if="open" class="card absolute -right-14 z-20 mt-3 w-80 max-w-[calc(100vw-2rem)] p-0 shadow-lg sm:right-0 sm:p-0">
      <h2 class="border-b border-line px-5 py-3 text-xl">Notifications</h2>
      <p v-if="!notifications.length" class="px-5 py-6 text-center text-sm text-muted">Aucune notification.</p>
      <ul v-else class="max-h-96 divide-y divide-line overflow-y-auto">
        <li v-for="notification in notifications" :key="notification.id" class="px-5 py-3">
          <p class="text-sm">{{ notification.text }}</p>
          <p class="mt-1 text-xs text-muted">{{ formatTime(notification.createdAt) }}</p>
        </li>
      </ul>
    </div>
  </div>

  <Teleport to="body">
    <div class="fixed right-6 bottom-6 z-30 flex w-80 max-w-[calc(100vw-3rem)] flex-col gap-3">
      <div v-for="toast in toasts" :key="toast.id" class="rounded-2xl bg-ink px-5 py-4 text-white shadow-lg" role="status">
        <p class="text-sm font-semibold">{{ toast.text }}</p>
      </div>
    </div>
  </Teleport>
</template>
