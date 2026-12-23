<script setup lang="ts">
import { computed, watch } from "vue";
import { useRouter } from "vue-router";
import { currentUser, logout } from "./auth";
import AppLogo from "./components/AppLogo.vue";
import NotificationBell from "./components/NotificationBell.vue";
import { closeStream, openStream } from "./stream";

const router = useRouter();
const isAdmin = computed(() => currentUser.value?.role === "ADMIN");
const initial = computed(() => currentUser.value?.username.charAt(0).toUpperCase() ?? "");

watch(
  () => currentUser.value?.id,
  (id) => (id ? openStream() : closeStream()),
  { immediate: true },
);

async function onLogout() {
  await logout();
  await router.push("/connexion");
}
</script>

<template>
  <div class="min-h-screen">
    <header v-if="currentUser" class="sticky top-0 z-10 bg-surface/95 backdrop-blur">
      <div class="mx-auto flex max-w-6xl items-center justify-between gap-6 px-6 py-4">
        <RouterLink to="/"><AppLogo /></RouterLink>

        <nav class="hidden items-center gap-6 text-sm font-semibold uppercase sm:flex">
          <RouterLink to="/" class="hover:underline" exact-active-class="underline decoration-2 underline-offset-4">
            Ventes
          </RouterLink>
          <RouterLink
            v-if="isAdmin"
            to="/admin"
            class="hover:underline"
            active-class="underline decoration-2 underline-offset-4"
          >
            Espace admin
          </RouterLink>
        </nav>

        <div class="flex items-center gap-3">
          <NotificationBell />
          <div class="flex items-center gap-2.5">
            <span
              class="flex size-10 items-center justify-center rounded-full border-2 border-ink text-sm font-bold"
              :class="isAdmin ? 'bg-pink' : 'bg-sky'"
            >
              {{ initial }}
            </span>
            <div class="hidden leading-tight md:block">
              <p class="text-sm font-semibold">{{ currentUser.username }}</p>
              <p class="text-xs text-muted">{{ isAdmin ? "Commissaire-priseur" : "Enchérisseur" }}</p>
            </div>
          </div>
          <button class="btn-ghost" @click="onLogout">Déconnexion</button>
        </div>
      </div>
    </header>

    <main class="mx-auto max-w-6xl px-6 py-10">
      <RouterView />
    </main>
  </div>
</template>
