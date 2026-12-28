<script setup lang="ts">
import { computed, watch } from "vue";
import { useRoute, useRouter } from "vue-router";
import { currentUser, logout } from "./auth";
import AppLogo from "./components/AppLogo.vue";
import NotificationBell from "./components/NotificationBell.vue";
import { closeStream, openStream } from "./stream";

const route = useRoute();
const router = useRouter();
const isAdmin = computed(() => currentUser.value?.role === "ADMIN");
const initial = computed(() => currentUser.value?.username.charAt(0).toUpperCase() ?? "");

watch(
  () => currentUser.value?.id,
  () => {
    closeStream();
    openStream();
  },
  { immediate: true },
);

async function onLogout() {
  await logout();
  await router.push("/");
}
</script>

<template>
  <header v-if="route.path !== '/connexion'" class="sticky top-0 z-10 border-b border-line bg-white">
    <div class="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
      <div class="flex items-center gap-8">
        <RouterLink to="/" aria-label="Accueil"><AppLogo class="h-6 sm:h-9" /></RouterLink>
        <nav class="hidden items-center gap-6 text-sm font-semibold sm:flex">
          <RouterLink to="/" class="text-muted hover:text-ink" exact-active-class="!text-ink">Ventes</RouterLink>
          <RouterLink v-if="isAdmin" to="/admin" class="text-muted hover:text-ink" active-class="!text-ink">
            Espace admin
          </RouterLink>
        </nav>
      </div>

      <RouterLink v-if="!currentUser" to="/connexion" class="btn-primary">Se connecter</RouterLink>
      <div v-else class="flex items-center gap-2 sm:gap-3">
        <RouterLink v-if="isAdmin" to="/admin" class="btn-ghost px-3 sm:hidden">Admin</RouterLink>
        <NotificationBell />
        <div class="hidden items-center gap-2.5 md:flex">
          <span class="flex size-10 items-center justify-center rounded-full bg-ink font-display font-bold text-white">
            {{ initial }}
          </span>
          <div class="leading-tight">
            <p class="text-sm font-semibold">{{ currentUser.username }}</p>
            <p class="text-xs text-muted">{{ isAdmin ? "Commissaire-priseur" : "Enchérisseur" }}</p>
          </div>
        </div>
        <button class="btn-ghost px-3 sm:px-5" aria-label="Déconnexion" @click="onLogout">
          <svg viewBox="0 0 24 24" class="size-4 sm:hidden" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
            <path d="M10 4H5v16h5M15 8l4 4-4 4M19 12H9" stroke-linecap="round" stroke-linejoin="round" />
          </svg>
          <span class="hidden sm:inline">Déconnexion</span>
        </button>
      </div>
    </div>
  </header>

  <main class="mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-8">
    <RouterView />
  </main>
</template>
