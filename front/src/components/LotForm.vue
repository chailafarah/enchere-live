<script setup lang="ts">
import { reactive, ref } from "vue";
import { toJpeg } from "../images";
import { createLot, uploadLotPhoto } from "../lots";
import ChatImage from "./ChatImage.vue";

const emptyForm = () => ({ title: "", description: "", startPrice: 10, durationMinutes: 10, startsAt: "" });

const form = reactive(emptyForm());
const sending = ref(false);
const error = ref("");
const photo = ref<Blob | null>(null);
const createdId = ref<number | null>(null);

async function pickPhoto(event: Event) {
  const file = (event.target as HTMLInputElement).files?.[0];
  error.value = "";
  try {
    photo.value = file ? await toJpeg(file) : null;
  } catch {
    photo.value = null;
    error.value = "Ce fichier n'est pas une image";
  }
}

async function submit() {
  if (sending.value) return;
  sending.value = true;
  error.value = "";
  createdId.value = null;
  try {
    const id = await createLot({
      ...form,
      startsAt: form.startsAt ? new Date(form.startsAt).toISOString() : null,
    });
    createdId.value = id;
    Object.assign(form, emptyForm());
    const chosen = photo.value;
    photo.value = null;
    if (chosen) await uploadLotPhoto(id, chosen);
  } catch (e) {
    error.value = e instanceof Error ? e.message : "Création impossible";
  } finally {
    sending.value = false;
  }
}
</script>

<template>
  <form class="card" @submit.prevent="submit">
    <h2 class="text-xl">Créer un lot</h2>

    <label class="label mt-5" for="lot-title">Titre</label>
    <input id="lot-title" v-model="form.title" class="input" maxlength="100" required />

    <label class="label mt-4" for="lot-description">Description</label>
    <textarea id="lot-description" v-model="form.description" class="input" rows="3" maxlength="1000" required />

    <span class="label mt-4">Photo</span>
    <div class="flex items-center gap-4">
      <ChatImage v-if="photo" :key="photo.size" :data="photo" alt="Photo choisie" class="size-20 rounded-xl object-cover" />
      <label class="btn-ghost cursor-pointer focus-within:outline-2 focus-within:outline-brand">
        {{ photo ? "Changer la photo" : "Choisir une photo" }}
        <input type="file" accept="image/*" class="sr-only" @change="pickPhoto" />
      </label>
    </div>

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

    <p v-if="error" class="mt-3 text-sm font-semibold text-live">{{ error }}</p>
    <p v-if="createdId" class="mt-3 text-sm font-semibold text-brand" role="status">
      Lot créé. <RouterLink :to="`/lots/${createdId}`" class="underline">Voir la salle</RouterLink>
    </p>

    <button class="btn-primary mt-5" :disabled="sending">Créer le lot</button>
  </form>
</template>
