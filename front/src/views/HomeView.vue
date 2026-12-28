<script setup lang="ts">
import { computed, onMounted } from "vue";
import { currentUser } from "../auth";
import LiveBadges from "../components/LiveBadges.vue";
import LotCard from "../components/LotCard.vue";
import LotCountdown from "../components/LotCountdown.vue";
import LotPhoto from "../components/LotPhoto.vue";
import NewsFeed from "../components/NewsFeed.vue";
import { clockOffset, formatPrice, loadLots, lots, lotsStatus, type LotStatus } from "../lots";

const groups: { status: LotStatus; title: string }[] = [
  { status: "OPEN", title: "En direct maintenant" },
  { status: "SCHEDULED", title: "Bientôt en vente" },
  { status: "CLOSED", title: "Ventes terminées" },
];

const sections = computed(() =>
  groups
    .map((group) => ({ ...group, lots: lots.value.filter((lot) => lot.status === group.status) }))
    .filter((group) => group.lots.length > 0),
);

const nextToEnd = computed(
  () =>
    lots.value
      .filter((lot) => lot.status === "OPEN")
      .sort((a, b) => (a.endsAt ?? "").localeCompare(b.endsAt ?? ""))[0],
);

onMounted(loadLots);
</script>

<template>
  <section
    v-if="nextToEnd"
    class="grid overflow-hidden rounded-3xl bg-ink text-white md:grid-cols-[1.25fr_1fr]"
  >
    <div class="order-2 flex flex-col items-start justify-center p-6 sm:p-10 md:order-1">
      <LiveBadges :status="nextToEnd.status" :people="nextToEnd.bidders" />
      <h1 class="mt-4 text-4xl font-black sm:text-5xl lg:text-6xl">{{ nextToEnd.title }}</h1>
      <dl class="mt-6 flex gap-10">
        <div>
          <dt class="text-sm text-white/70">Prix actuel</dt>
          <dd class="font-display text-3xl font-extrabold">{{ formatPrice(nextToEnd.currentPrice) }}</dd>
        </div>
        <div v-if="nextToEnd.endsAt">
          <dt class="text-sm text-white/70">Fin dans</dt>
          <dd class="font-display text-3xl font-extrabold">
            <LotCountdown :target="nextToEnd.endsAt" :clock-offset="clockOffset" class="!text-inherit" />
          </dd>
        </div>
      </dl>
      <RouterLink :to="`/lots/${nextToEnd.id}`" class="btn mt-8 bg-brand-light text-ink hover:bg-white">
        {{ currentUser ? "Entrer dans la salle" : "Se connecter pour enchérir" }}
      </RouterLink>
    </div>
    <div class="relative order-1 h-60 md:order-2 md:h-auto md:min-h-[400px]">
      <LotPhoto :lot="nextToEnd" class="absolute inset-0" />
    </div>
  </section>
  <h1 v-else class="text-4xl font-black sm:text-5xl">Les ventes</h1>

  <div class="mt-10 grid items-start gap-10 lg:grid-cols-[1fr_320px]">
    <div>
      <p v-if="lotsStatus === 'loading'" class="text-muted">Chargement des lots…</p>
      <p v-else-if="lotsStatus === 'error'" class="card font-semibold">Impossible de charger les lots</p>
      <p v-else-if="!lots.length" class="card">Aucun lot pour le moment.</p>

      <section v-for="section in sections" :key="section.status" class="mb-12">
        <h2 class="text-2xl">{{ section.title }}</h2>
        <div class="mt-5 grid grid-cols-2 gap-x-4 gap-y-8 sm:gap-x-6 xl:grid-cols-3">
          <LotCard v-for="lot in section.lots" :key="lot.id" :lot="lot" />
        </div>
      </section>
    </div>
    <NewsFeed />
  </div>
</template>
