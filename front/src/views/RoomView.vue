<script setup lang="ts">
import { computed, nextTick, onMounted, onUnmounted, ref, watch } from "vue";
import { useRoute } from "vue-router";
import { currentUser } from "../auth";
import BidPanel from "../components/BidPanel.vue";
import LotCountdown from "../components/LotCountdown.vue";
import { formatPrice, formatTime, statusColors, statusLabels, type RoomLot } from "../lots";
import { socket, type Ack } from "../socket";

type Role = "USER" | "ADMIN";

type Message = {
  id: number;
  text: string;
  createdAt: string;
  user: { id: number; username: string; role: Role };
};

type TypingUser = { id: number; username: string };

const TYPING_STOP_MS = 2000;

type PresentUser = { id: number; username: string; role: Role };

const route = useRoute();
const lotId = computed(() => Number(route.params.id));
const isAdmin = computed(() => currentUser.value?.role === "ADMIN");

const lot = ref<RoomLot | null>(null);
const clockOffset = ref(0);
const messages = ref<Message[]>([]);
const present = ref<PresentUser[]>([]);
const error = ref("");
const connected = ref(socket.connected);
const draft = ref("");
const sending = ref(false);
const chatError = ref("");
const banError = ref("");
const typingUsers = ref<TypingUser[]>([]);
const missedCount = ref(0);
const firstMissedId = ref<number | null>(null);
let joined = false;
let isTyping = false;
let typingTimer: ReturnType<typeof setTimeout> | undefined;

const typingText = computed(() => {
  const names = typingUsers.value.map((user) => user.username);
  if (names.length === 0) return "";
  if (names.length === 1) return `${names[0]} est en train d'écrire…`;
  if (names.length === 2) return `${names[0]} et ${names[1]} sont en train d'écrire…`;
  return "Plusieurs personnes sont en train d'écrire…";
});

const chatBox = ref<HTMLElement | null>(null);

async function scrollChatToBottom() {
  await nextTick();
  chatBox.value?.scrollTo({ top: chatBox.value.scrollHeight });
}

function onLotUpdated(updated: RoomLot) {
  lot.value = updated;
  clockOffset.value = new Date(updated.serverTime).getTime() - Date.now();
}

function setTyping(typing: boolean) {
  clearTimeout(typingTimer);
  if (typing) typingTimer = setTimeout(() => setTyping(false), TYPING_STOP_MS);
  if (typing === isTyping) return;
  isTyping = typing;
  socket.emit("chat:typing", typing);
}

function onTyping({ user, typing }: { user: TypingUser; typing: boolean }) {
  if (user.id === currentUser.value?.id) return;
  typingUsers.value = typingUsers.value.filter((other) => other.id !== user.id);
  if (typing) typingUsers.value.push(user);
}

function joinRoom() {
  const lastId = joined ? (messages.value.at(-1)?.id ?? 0) : null;
  socket.emit(
    "room:join",
    lotId.value,
    lastId,
    (res: Ack<{ lot: RoomLot; messages: Message[]; present: PresentUser[]; typing: TypingUser[] }>) => {
      if (!res.ok) {
        error.value = res.error;
        lot.value = null;
        return;
      }
      error.value = "";
      joined = true;
      onLotUpdated(res.lot);
      // Un message peut arriver en direct avant cette réponse
      const received = new Set(res.messages.map((message) => message.id));
      const live = messages.value.filter((message) => message.id > (lastId ?? 0) && !received.has(message.id));
      messages.value = [...res.messages, ...live];
      present.value = res.present;
      typingUsers.value = res.typing.filter((user) => user.id !== currentUser.value?.id);

      const missed = lastId === null ? [] : res.messages.filter((message) => message.id > lastId);
      missedCount.value = missed.length;
      firstMissedId.value = missed[0]?.id ?? null;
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
  sending.value = false;
  typingUsers.value = [];
  clearTimeout(typingTimer);
  isTyping = false;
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

function onMessageDeleted(messageId: number) {
  messages.value = messages.value.filter((message) => message.id !== messageId);
}

function onBanned() {
  lot.value = null;
  error.value = "Vous avez été exclu de cette salle";
}

function banUser(user: PresentUser) {
  if (!window.confirm(`Exclure ${user.username} de cette salle ?`)) return;
  banError.value = "";
  socket.emit("room:ban", user.id, (res: Ack) => {
    if (!res.ok) banError.value = res.error;
  });
}

function deleteMessage(message: Message) {
  chatError.value = "";
  socket.emit("chat:delete", message.id, (res: Ack) => {
    if (!res.ok) chatError.value = res.error;
  });
}

function sendMessage() {
  const text = draft.value.trim();
  if (!text || sending.value) return;
  setTyping(false);
  sending.value = true;
  chatError.value = "";
  socket.emit("chat:send", text, (res: Ack) => {
    sending.value = false;
    if (res.ok) {
      draft.value = "";
      firstMissedId.value = null;
    } else chatError.value = res.error;
  });
}

onMounted(() => {
  socket.on("connect", onConnect);
  socket.on("disconnect", onDisconnect);
  socket.on("connect_error", onConnectError);
  socket.on("lot:updated", onLotUpdated);
  socket.on("chat:message", onMessage);
  socket.on("chat:typing", onTyping);
  socket.on("chat:deleted", onMessageDeleted);
  socket.on("room:presence", onPresence);
  socket.on("room:banned", onBanned);
  if (socket.connected) joinRoom();
  else socket.connect();
});

onUnmounted(() => {
  clearTimeout(typingTimer);
  socket.emit("room:leave");
  socket.off("connect", onConnect);
  socket.off("disconnect", onDisconnect);
  socket.off("connect_error", onConnectError);
  socket.off("lot:updated", onLotUpdated);
  socket.off("chat:message", onMessage);
  socket.off("chat:typing", onTyping);
  socket.off("chat:deleted", onMessageDeleted);
  socket.off("room:presence", onPresence);
  socket.off("room:banned", onBanned);
});

watch(lotId, () => {
  messages.value = [];
  joined = false;
  setTyping(false);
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
          <span class="badge" :class="statusColors[lot.status]">{{ statusLabels[lot.status] }}</span>
          <span v-if="!connected" class="badge bg-yellow">Reconnexion…</span>
        </div>
        <h1 class="mt-4 text-5xl sm:text-6xl">{{ lot.title }}</h1>
        <p class="mt-4 text-muted">{{ lot.description }}</p>

        <div class="mt-6 flex flex-wrap items-end justify-between gap-4 border-t-2 border-ink pt-6">
          <div>
            <p class="text-sm font-semibold uppercase text-muted">
              {{ lot.status === "CLOSED" ? "Prix final" : "Prix actuel" }}
            </p>
            <p class="font-display text-5xl">{{ formatPrice(lot.currentPrice) }}</p>
          </div>
          <p v-if="lot.status === 'CLOSED'" class="text-sm">
            Remporté par <strong>{{ lot.winner?.username ?? "personne" }}</strong>
          </p>
          <div v-else class="text-right">
            <p class="text-sm font-semibold uppercase text-muted">
              {{ lot.status === "OPEN" ? "Temps restant" : "Ouverture dans" }}
            </p>
            <LotCountdown :target="lot.endsAt ?? lot.startsAt" :clock-offset="clockOffset" />
          </div>
        </div>
      </div>

      <BidPanel :lot="lot" :connected="connected" />

      <div class="card">
        <h2 class="text-2xl">Dans la salle ({{ present.length }})</h2>
        <ul class="mt-4 flex flex-wrap gap-2">
          <li v-for="user in present" :key="user.id" class="badge" :class="user.role === 'ADMIN' ? 'bg-pink' : 'bg-sky'">
            {{ user.username }}
            <span v-if="user.id === currentUser?.id" class="font-normal normal-case">(vous)</span>
            <button
              v-if="isAdmin && user.role !== 'ADMIN'"
              class="cursor-pointer font-normal normal-case underline"
              :aria-label="`Exclure ${user.username}`"
              @click="banUser(user)"
            >
              Exclure
            </button>
          </li>
        </ul>
        <p v-if="banError" class="mt-3 text-sm font-semibold text-orange">{{ banError }}</p>
      </div>
    </section>

    <section class="card flex h-[560px] flex-col p-0">
      <h2 class="border-b-2 border-ink px-6 py-4 text-2xl">Chat de la salle</h2>

      <div ref="chatBox" class="flex-1 space-y-3 overflow-y-auto px-6 py-4">
        <p v-if="!messages.length" class="text-center text-sm text-muted">Aucun message pour le moment.</p>
        <template v-for="message in messages" :key="message.id">
          <p v-if="message.id === firstMissedId" class="border-t-2 border-orange pt-2 text-center text-xs font-semibold text-orange">
            {{ missedCount }} {{ missedCount > 1 ? "messages reçus" : "message reçu" }} pendant votre absence
          </p>
          <div class="flex flex-col" :class="message.user.id === currentUser?.id ? 'items-end' : 'items-start'">
            <p class="text-xs text-muted">
              <strong class="text-ink">{{ message.user.username }}</strong>
              <span v-if="message.user.role === 'ADMIN'"> · commissaire-priseur</span>
              · {{ formatTime(message.createdAt) }}
              <button v-if="isAdmin" class="ml-1 cursor-pointer underline" @click="deleteMessage(message)">
                Supprimer
              </button>
            </p>
            <p
              class="mt-1 max-w-[85%] rounded-2xl border-2 border-ink px-3 py-2 text-sm break-words"
              :class="message.user.id === currentUser?.id ? 'bg-yellow' : 'bg-white'"
            >
              {{ message.text }}
            </p>
          </div>
        </template>
      </div>

      <p class="h-6 px-6 text-xs text-muted" aria-live="polite">{{ typingText }}</p>

      <form class="border-t-2 border-ink p-4" @submit.prevent="sendMessage">
        <p v-if="chatError" class="mb-2 text-sm font-semibold text-orange">{{ chatError }}</p>
        <div class="flex gap-2">
          <input
            v-model="draft"
            class="input"
            maxlength="500"
            placeholder="Votre message…"
            :disabled="!connected"
            @input="setTyping(draft.trim() !== '')"
          />
          <button class="btn-primary" :disabled="!connected || sending || !draft.trim()">Envoyer</button>
        </div>
      </form>
    </section>
  </div>
</template>
