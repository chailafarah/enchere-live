<script setup lang="ts">
import { computed } from "vue";
import { dashboard } from "../dashboard";
import { formatPrice, formatTime, statusColors, statusLabels } from "../lots";

const stats = computed(() => {
  const rooms = dashboard.value?.rooms ?? [];
  return [
    { label: "Personnes connectées", value: dashboard.value?.connectedUsers ?? 0 },
    { label: "Ventes en cours", value: rooms.filter((room) => room.status === "OPEN").length },
    { label: "Enchérisseurs en salle", value: rooms.reduce((total, room) => total + room.bidders, 0) },
  ];
});
</script>

<template>
  <section class="card">
    <h2 class="text-xl">Tableau de bord</h2>
    <p v-if="!dashboard" class="mt-4 text-sm text-muted">Chargement…</p>

    <template v-else>
      <dl class="mt-5 grid gap-4 sm:grid-cols-3">
        <div v-for="stat in stats" :key="stat.label" class="rounded-xl bg-soft p-4">
          <dt class="text-sm text-muted">{{ stat.label }}</dt>
          <dd class="mt-1 font-display text-4xl font-extrabold tabular-nums">{{ stat.value }}</dd>
        </div>
      </dl>

      <p v-if="!dashboard.rooms.length" class="mt-6 text-sm text-muted">Aucune salle active.</p>
      <div v-else class="mt-6 overflow-x-auto">
        <table class="w-full min-w-[680px] text-left text-sm">
          <thead class="border-b border-line text-muted">
            <tr>
              <th class="py-2 pr-4">Salle</th>
              <th class="py-2 pr-4">Statut</th>
              <th class="py-2 pr-4 text-right">Prix</th>
              <th class="py-2 pr-4 text-right">Enchérisseurs</th>
              <th class="py-2 pr-4 text-right">Offres</th>
              <th class="py-2 pr-4 text-right">Messages</th>
              <th class="py-2 text-right">Horaire</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-line tabular-nums">
            <tr v-for="room in dashboard.rooms" :key="room.id">
              <td class="py-3 pr-4 font-semibold">
                <RouterLink :to="`/lots/${room.id}`" class="hover:underline">{{ room.title }}</RouterLink>
              </td>
              <td class="py-3 pr-4 whitespace-nowrap">
                <span class="badge" :class="statusColors[room.status]">{{ statusLabels[room.status] }}</span>
              </td>
              <td class="py-3 pr-4 text-right whitespace-nowrap">{{ formatPrice(room.currentPrice) }}</td>
              <td class="py-3 pr-4 text-right">{{ room.bidders }}</td>
              <td class="py-3 pr-4 text-right">{{ room.bidCount }}</td>
              <td class="py-3 pr-4 text-right">{{ room.messageCount }}</td>
              <td class="py-3 text-right whitespace-nowrap">
                {{ room.endsAt ? `Fin ${formatTime(room.endsAt)}` : `Ouverture ${formatTime(room.startsAt)}` }}
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </template>
  </section>
</template>
