<script setup lang="ts">
import { ref } from "vue";
import { publishNews } from "../news";

const title = ref("");
const content = ref("");
const sending = ref(false);
const error = ref("");
const success = ref(false);

async function submit() {
  if (sending.value) return;
  sending.value = true;
  error.value = "";
  success.value = false;
  try {
    await publishNews(title.value, content.value);
    title.value = "";
    content.value = "";
    success.value = true;
  } catch (e) {
    error.value = e instanceof Error ? e.message : "Publication impossible";
  } finally {
    sending.value = false;
  }
}
</script>

<template>
  <form class="card" @submit.prevent="submit">
    <h2 class="text-xl">Publier une actualité</h2>

    <label class="label mt-5" for="news-title">Titre</label>
    <input id="news-title" v-model="title" class="input" maxlength="100" required />

    <label class="label mt-4" for="news-content">Texte</label>
    <textarea id="news-content" v-model="content" class="input" rows="4" maxlength="1000" required />

    <p v-if="error" class="mt-3 text-sm font-semibold text-live">{{ error }}</p>
    <p v-if="success" class="mt-3 text-sm font-semibold text-brand" role="status">Actualité publiée.</p>

    <button class="btn-primary mt-5" :disabled="sending">Publier</button>
  </form>
</template>
