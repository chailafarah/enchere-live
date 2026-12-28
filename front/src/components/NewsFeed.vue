<script setup lang="ts">
import { newsList } from "../news";

const formatDate = (date: string) =>
  new Date(date).toLocaleString("fr-FR", { day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" });
</script>

<template>
  <section class="card p-0 sm:p-0">
    <h2 class="border-b border-line px-5 py-4 text-xl">Actualités</h2>
    <p v-if="!newsList.length" class="px-5 py-6 text-sm text-muted">Aucune actualité pour le moment.</p>
    <ul v-else class="max-h-[480px] divide-y divide-line overflow-y-auto" aria-live="polite">
      <li v-for="news in newsList" :key="news.id" class="px-5 py-4">
        <p class="text-xs text-muted">{{ formatDate(news.createdAt) }}</p>
        <p class="mt-1 font-semibold break-words">{{ news.title }}</p>
        <p class="mt-1 text-sm break-words whitespace-pre-line text-muted">{{ news.content }}</p>
      </li>
    </ul>
  </section>
</template>
