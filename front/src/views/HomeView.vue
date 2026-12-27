<script setup lang="ts">
import { computed, onMounted } from "vue";
import { currentUser } from "../auth";
import LotCard from "../components/LotCard.vue";
import NewsFeed from "../components/NewsFeed.vue";
import { loadLots, lots, lotsStatus, type LotStatus } from "../lots";

const groups: { status: LotStatus; title: string }[] = [
  { status: "OPEN", title: "En cours" },
  { status: "SCHEDULED", title: "À venir" },
  { status: "CLOSED", title: "Terminés" },
];

const sections = computed(() =>
  groups
    .map((group) => ({ ...group, lots: lots.value.filter((lot) => lot.status === group.status) }))
    .filter((group) => group.lots.length > 0),
);

onMounted(loadLots);
</script>

<template>
  <section class="py-6 text-center">
    <p class="sticker">Ventes en direct</p>
    <h1 class="mt-3 text-6xl sm:text-8xl">Bonjour {{ currentUser?.username }}</h1>
    <p class="mx-auto mt-6 max-w-xl text-lg">
      Choisissez un lot pour rejoindre sa salle.
    </p>
  </section>

  <div class="mt-6 grid items-start gap-6 lg:grid-cols-[1fr_340px]">
    <div>
      <p v-if="lotsStatus === 'loading'" class="text-center text-muted">Chargement des lots…</p>
      <p v-else-if="lotsStatus === 'error'" class="card text-center font-semibold">Impossible de charger les lots</p>
      <p v-else-if="!lots.length" class="card text-center">Aucun lot pour le moment.</p>

      <section v-for="section in sections" :key="section.status" class="mb-10">
        <h2 class="text-3xl">{{ section.title }} ({{ section.lots.length }})</h2>
        <div class="mt-5 grid gap-6 sm:grid-cols-2">
          <LotCard v-for="lot in section.lots" :key="lot.id" :lot="lot" />
        </div>
      </section>
    </div>
    <NewsFeed />
  </div>
</template>
