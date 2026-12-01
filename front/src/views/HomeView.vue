<script setup lang="ts">
import { onMounted, ref } from "vue";

const serveurOk = ref<boolean | null>(null);

onMounted(async () => {
  try {
    const res = await fetch("/api/health");
    serveurOk.value = res.ok;
  } catch {
    serveurOk.value = false;
  }
});
</script>

<template>
  <h1 class="text-4xl font-bold">Les enchères en direct</h1>
  <p class="mt-4 text-lg text-slate-600">
    Rejoignez une salle, discutez et faites vos offres en temps réel.
  </p>
  <p class="mt-8">
    <span v-if="serveurOk === null">Connexion au serveur…</span>
    <span v-else-if="serveurOk" class="text-green-700">Serveur en ligne</span>
    <span v-else class="text-red-700">Serveur injoignable</span>
  </p>
</template>
