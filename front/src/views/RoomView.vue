<script setup lang="ts">
import { computed, nextTick, onMounted, onUnmounted, ref, watch } from "vue";
import { useRoute } from "vue-router";
import { currentUser } from "../auth";
import { socket, type Ack } from "../socket";

type Role = "USER" | "ADMIN";

type Lot = {
  id: number;
  title: string;
  description: string;
  currentPrice: number;
  status: "SCHEDULED" | "OPEN" | "CLOSED";
  startsAt: string;
  endsAt: string | null;
  winner: { username: string } | null;
};

type Message = {
  id: number;
  text: string;
  createdAt: string;
  user: { id: number; username: string; role: Role };
};

type PresentUser = { id: number; username: string; role: Role };

const route = useRoute();
const lotId = computed(() => Number(route.params.id));

const lot = ref<Lot | null>(null);
const messages = ref<Message[]>([]);
const present = ref<PresentUser[]>([]);
const error = ref("");
const connected = ref(socket.connected);
const draft = ref("");
const sending = ref(false);
const chatError = ref("");
const chatBox = ref<HTMLElement | null>(null);

const statusLabel = computed(() => {
  if (!lot.value) return "";
  return { SCHEDULED: "À venir", OPEN: "En cours", CLOSED: "Terminé" }[lot.value.status];
});

const price = (value: number) => `${value.toLocaleString("fr-FR")} €`;
const time = (date: string) =>
  new Date(date).toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" });

async function scrollChatToBottom() {
  await nextTick();
  chatBox.value?.scrollTo({ top: chatBox.value.scrollHeight });
}

function joinRoom() {
  socket.emit(
    "room:join",
    lotId.value,
    (res: Ack<{ lot: Lot; messages: Message[]; present: PresentUser[] }>) => {
      if (!res.ok) {
        error.value = res.error;
        lot.value = null;
        return;
      }
      error.value = "";
      lot.value = res.lot;
      messages.value = res.messages;
      present.value = res.present;
      scrollChatToBottom();
    },
  );
}

function onConnect() {
  connected.value = true;
  joinRoom();
}

function onDisconnect() {
  connected.value = false;
}

function onConnectError(err: Error) {
  connected.value = false;
  error.value = err.message;
}

function onMessage(message: Message) {
  messages.value.push(message);
  scrollChatToBottom();
}

function onPresence(users: PresentUser[]) {
  present.value = users;
}

function sendMessage() {
  const text = draft.value.trim();
  if (!text || sending.value) return;
  sending.value = true;
  chatError.value = "";
  socket.emit("chat:send", text, (res: Ack) => {
    sending.value = false;
    if (res.ok) draft.value = "";
    else chatError.value = res.error;
  });
}

onMounted(() => {
  socket.on("connect", onConnect);
  socket.on("disconnect", onDisconnect);
  socket.on("connect_error", onConnectError);
  socket.on("chat:message", onMessage);
  socket.on("room:presence", onPresence);
  if (socket.connected) joinRoom();
  else socket.connect();
});

onUnmounted(() => {
  socket.emit("room:leave");
  socket.off("connect", onConnect);
  socket.off("disconnect", onDisconnect);
  socket.off("connect_error", onConnectError);
  socket.off("chat:message", onMessage);
  socket.off("room:presence", onPresence);
});

watch(lotId, () => {
  if (socket.connected) joinRoom();
});
</script>

<template>
  <RouterLink to="/" class="text-sm font-semibold uppercase hover:underline">← Toutes les ventes</RouterLink>

  <div v-if="error && !lot" class="card mt-6 text-center">
    <p class="text-lg font-semibold">{{ error }}</p>
  </div>

  <div v-else-if="lot" class="mt-6 grid gap-6 lg:grid-cols-[1fr_380px]">
    <section class="space-y-6">
      <div class="card">
        <div class="flex flex-wrap items-center gap-2">
          <span
            class="badge"
            :class="{ 'bg-orange text-white': lot.status === 'OPEN', 'bg-sky': lot.status === 'SCHEDULED', 'bg-white': lot.status === 'CLOSED' }"
          >
            {{ statusLabel }}
          </span>
          <span v-if="!connected" class="badge bg-yellow">Reconnexion…</span>
        </div>
        <h1 class="mt-4 text-5xl sm:text-6xl">{{ lot.title }}</h1>
        <p class="mt-4 text-muted">{{ lot.description }}</p>

        <div class="mt-6 flex flex-wrap items-end justify-between gap-4 border-t-2 border-ink pt-6">
          <div>
            <p class="text-sm font-semibold uppercase text-muted">
              {{ lot.status === "CLOSED" ? "Prix final" : "Prix actuel" }}
            </p>
            <p class="font-display text-5xl">{{ price(lot.currentPrice) }}</p>
          </div>
          <p v-if="lot.status === 'CLOSED'" class="text-sm">
            Remporté par <strong>{{ lot.winner?.username ?? "personne" }}</strong>
          </p>
          <p v-else-if="lot.status === 'SCHEDULED'" class="text-sm">Ouverture à {{ time(lot.startsAt) }}</p>
          <p v-else-if="lot.endsAt" class="text-sm">Fin prévue à {{ time(lot.endsAt) }}</p>
        </div>
      </div>

      <div class="card">
        <h2 class="text-2xl">Dans la salle ({{ present.length }})</h2>
        <ul class="mt-4 flex flex-wrap gap-2">
          <li v-for="user in present" :key="user.id" class="badge" :class="user.role === 'ADMIN' ? 'bg-pink' : 'bg-sky'">
            {{ user.username }}
            <span v-if="user.id === currentUser?.id" class="font-normal normal-case">(vous)</span>
          </li>
        </ul>
      </div>
    </section>

    <section class="card flex h-[560px] flex-col p-0">
      <h2 class="border-b-2 border-ink px-6 py-4 text-2xl">Chat de la salle</h2>

      <div ref="chatBox" class="flex-1 space-y-3 overflow-y-auto px-6 py-4">
        <p v-if="!messages.length" class="text-center text-sm text-muted">Aucun message pour le moment.</p>
        <div
          v-for="message in messages"
          :key="message.id"
          class="flex flex-col"
          :class="message.user.id === currentUser?.id ? 'items-end' : 'items-start'"
        >
          <p class="text-xs text-muted">
            <strong class="text-ink">{{ message.user.username }}</strong>
            <span v-if="message.user.role === 'ADMIN'"> · commissaire-priseur</span>
            · {{ time(message.createdAt) }}
          </p>
          <p
            class="mt-1 max-w-[85%] rounded-2xl border-2 border-ink px-3 py-2 text-sm break-words"
            :class="message.user.id === currentUser?.id ? 'bg-yellow' : 'bg-white'"
          >
            {{ message.text }}
          </p>
        </div>
      </div>

      <form class="border-t-2 border-ink p-4" @submit.prevent="sendMessage">
        <p v-if="chatError" class="mb-2 text-sm font-semibold text-orange">{{ chatError }}</p>
        <div class="flex gap-2">
          <input v-model="draft" class="input" maxlength="500" placeholder="Votre message…" :disabled="!connected" />
          <button class="btn-primary" :disabled="!connected || sending || !draft.trim()">Envoyer</button>
        </div>
      </form>
    </section>
  </div>
</template>
