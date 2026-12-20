<script setup lang="ts">
import { ref } from "vue";
import { useRouter } from "vue-router";
import { login } from "../auth";
import AppLogo from "../components/AppLogo.vue";

const router = useRouter();
const email = ref("");
const password = ref("");
const error = ref("");
const loading = ref(false);

const features = [
  { title: "Salles en direct", text: "Chat et présents", class: "bg-orange -rotate-3" },
  { title: "Offres instantanées", text: "Validées par le serveur", class: "bg-yellow rotate-2" },
  { title: "Notifications", text: "Sur toutes les pages", class: "bg-sky -rotate-1" },
];

async function onSubmit() {
  error.value = "";
  loading.value = true;
  try {
    const user = await login(email.value, password.value);
    await router.push(user.role === "ADMIN" ? "/admin" : "/");
  } catch (e) {
    error.value = e instanceof Error ? e.message : "Connexion impossible";
  } finally {
    loading.value = false;
  }
}
</script>

<template>
  <div class="grid min-h-[calc(100vh-5rem)] items-center gap-12 lg:grid-cols-[1.2fr_1fr]">
    <section>
      <AppLogo />
      <p class="sticker mt-10">Enchères en direct</p>
      <h1 class="mt-3 text-6xl sm:text-7xl">Chaque lot se joue en direct</h1>
      <p class="mt-6 max-w-lg text-lg">
        Rejoignez la salle, suivez le prix en temps réel et faites votre offre avant la fin du compte à rebours.
      </p>
      <ul class="mt-10 grid gap-4 sm:grid-cols-3">
        <li
          v-for="feature in features"
          :key="feature.title"
          class="rounded-2xl border-2 border-ink p-4 shadow-[3px_3px_0_var(--color-ink)]"
          :class="feature.class"
        >
          <p class="font-display text-xl uppercase leading-tight">{{ feature.title }}</p>
          <p class="mt-1 text-sm">{{ feature.text }}</p>
        </li>
      </ul>
    </section>

    <section class="card mx-auto w-full max-w-md p-8">
      <h2 class="text-4xl">Connexion</h2>
      <p class="mt-2 text-sm text-muted">Connectez-vous pour rejoindre les ventes.</p>

      <form class="mt-8 space-y-5" @submit.prevent="onSubmit">
        <label class="block">
          <span class="label">Email</span>
          <input
            v-model="email"
            type="email"
            autocomplete="email"
            placeholder="vous@exemple.fr"
            required
            class="input"
          />
        </label>
        <label class="block">
          <span class="label">Mot de passe</span>
          <input
            v-model="password"
            type="password"
            autocomplete="current-password"
            placeholder="••••••••"
            required
            class="input"
          />
        </label>
        <p v-if="error" class="rounded-2xl border-2 border-ink bg-orange px-4 py-3 text-sm font-semibold">
          {{ error }}
        </p>
        <button type="submit" :disabled="loading" class="btn-primary w-full py-3 text-base">
          {{ loading ? "Connexion…" : "Se connecter →" }}
        </button>
      </form>
    </section>
  </div>
</template>
