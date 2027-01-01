<script setup lang="ts">
import { computed, ref, watch } from "vue";
import { useRoute, useRouter } from "vue-router";
import { login, register } from "../auth";
import AppLogo from "../components/AppLogo.vue";

const route = useRoute();
const router = useRouter();
const isRegister = computed(() => route.path === "/inscription");
const username = ref("");
const email = ref("");
const password = ref("");
const error = ref("");
const loading = ref(false);

watch(isRegister, () => {
  error.value = "";
  password.value = "";
});

async function onSubmit() {
  error.value = "";
  loading.value = true;
  try {
    const user = isRegister.value
      ? await register(username.value, email.value, password.value)
      : await login(email.value, password.value);
    const redirect = route.query.redirect;
    const home = user.role === "ADMIN" ? "/admin" : "/";
    await router.push(typeof redirect === "string" && redirect.startsWith("/") ? redirect : home);
  } catch (e) {
    error.value = e instanceof Error ? e.message : "Connexion impossible";
  } finally {
    loading.value = false;
  }
}
</script>

<template>
  <div class="mx-auto grid max-w-5xl overflow-hidden rounded-3xl border border-line md:min-h-[600px] md:grid-cols-2">
    <section
      class="flex flex-col justify-between gap-10 bg-ink p-8 text-white sm:p-10"
      style="--logo-accent: var(--color-brand-light)"
    >
      <RouterLink to="/" class="self-start" aria-label="Accueil"><AppLogo class="h-10" /></RouterLink>
      <div>
        <h1 class="text-4xl font-black sm:text-5xl">Enchérissez en direct, lot après lot.</h1>
        <p class="mt-4 max-w-sm text-white/75">
          Entrez dans la salle, suivez le prix seconde par seconde et faites votre offre avant la fin.
        </p>
      </div>
    </section>

    <section class="flex flex-col justify-center p-8 sm:p-10">
      <h2 class="text-3xl">{{ isRegister ? "Créer un compte" : "Connexion" }}</h2>
      <form class="mt-6 space-y-5" @submit.prevent="onSubmit">
        <label v-if="isRegister" class="block">
          <span class="label">Pseudo</span>
          <input
            v-model="username"
            autocomplete="username"
            minlength="3"
            maxlength="20"
            placeholder="Visible dans la salle"
            required
            class="input"
          />
        </label>
        <label class="block">
          <span class="label">Email</span>
          <input v-model="email" type="email" autocomplete="email" placeholder="vous@exemple.fr" required class="input" />
        </label>
        <label class="block">
          <span class="label">Mot de passe</span>
          <input
            v-model="password"
            type="password"
            :autocomplete="isRegister ? 'new-password' : 'current-password'"
            :minlength="isRegister ? 8 : undefined"
            :placeholder="isRegister ? '8 caractères minimum' : ''"
            required
            class="input"
          />
        </label>
        <p v-if="error" class="text-sm font-semibold text-live" role="alert">{{ error }}</p>
        <button type="submit" :disabled="loading" class="btn-primary w-full py-3 text-base">
          {{ loading ? "Un instant…" : isRegister ? "Créer mon compte" : "Se connecter" }}
        </button>
      </form>
      <p class="mt-6 text-sm">
        {{ isRegister ? "Déjà un compte ?" : "Pas encore de compte ?" }}
        <RouterLink
          :to="{ path: isRegister ? '/connexion' : '/inscription', query: route.query }"
          class="font-semibold text-brand underline"
        >
          {{ isRegister ? "Se connecter" : "Créer un compte" }}
        </RouterLink>
      </p>
    </section>
  </div>
</template>
