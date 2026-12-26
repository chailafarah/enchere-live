<script setup lang="ts">
import { reactive, ref } from "vue";
import { createLot } from "../lots";

const emptyForm = () => ({ title: "", description: "", startPrice: 10, durationMinutes: 10, startsAt: "" });

const form = reactive(emptyForm());
const sending = ref(false);
const error = ref("");
const createdId = ref<number | null>(null);

async function submit() {
  if (sending.value) return;
  sending.value = true;
  error.value = "";
  createdId.value = null;
  try {
    createdId.value = await createLot({
      ...form,
      startsAt: form.startsAt ? new Date(form.startsAt).toISOString() : null,
    });
    Object.assign(form, emptyForm());
  } catch (e) {
    error.value = e instanceof Error ? e.message : "Création impossible";
  } finally {
    sending.value = false;
  }
}
</script>

<template>
  <form class="card" @submit.prevent="submit">
    <h2 class="text-2xl">Créer un lot</h2>

    <label class="label mt-5" for="lot-title">Titre</label>
    <input id="lot-title" v-model="form.title" class="input" maxlength="100" required />

    <label class="label mt-4" for="lot-description">Description</label>
    <textarea id="lot-description" v-model="form.description" class="input" rows="3" maxlength="1000" required />

    <div class="mt-4 grid gap-4 sm:grid-cols-2">
      <div>
        <label class="label" for="lot-price">Prix de départ (€)</label>
        <input id="lot-price" v-model.number="form.startPrice" class="input" type="number" min="1" step="1" required />
      </div>
      <div>
        <label class="label" for="lot-duration">Durée (minutes)</label>
        <input
          id="lot-duration"
          v-model.number="form.durationMinutes"
          class="input"
          type="number"
          min="1"
          max="1440"
          step="1"
          required
        />
      </div>
    </div>

    <label class="label mt-4" for="lot-start">Ouverture (vide pour ouvrir tout de suite)</label>
    <input id="lot-start" v-model="form.startsAt" class="input" type="datetime-local" />

    <p v-if="error" class="mt-3 text-sm font-semibold text-orange">{{ error }}</p>
    <p v-if="createdId" class="mt-3 text-sm font-semibold" role="status">
      Lot créé. <RouterLink :to="`/lots/${createdId}`" class="underline">Voir la salle</RouterLink>
    </p>

    <button class="btn-primary mt-5" :disabled="sending">Créer le lot</button>
  </form>
</template>
