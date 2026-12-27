<script setup lang="ts">
import { computed, nextTick, onMounted, onUnmounted, ref, watch } from "vue";
import { useRoute } from "vue-router";
import { currentUser } from "../auth";
import BidPanel from "../components/BidPanel.vue";
import ChatImage from "../components/ChatImage.vue";
import LotCountdown from "../components/LotCountdown.vue";
import PrivateChat, { type PrivateMessage, type PrivateUser } from "../components/PrivateChat.vue";
import { toJpeg } from "../images";
import { formatPrice, formatTime, statusColors, statusLabels, type RoomLot } from "../lots";
import { socket, type Ack } from "../socket";

type Role = "USER" | "ADMIN";

type Message = {
  id: number;
  text: string;
  image: ArrayBuffer | null;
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
const image = ref<Blob | null>(null);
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

const privateUsers = ref<PrivateUser[]>([]);
const privateUnread = ref<Record<number, number>>({});
const privateUser = ref<PrivateUser | null>(null);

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

function openRoomChat() {
  privateUser.value = null;
  scrollChatToBottom();
}

function openPrivateChat(user: PrivateUser) {
  setTyping(false);
  if (!privateUsers.value.some((other) => other.id === user.id)) privateUsers.value.push(user);
  privateUnread.value[user.id] = 0;
  privateUser.value = user;
}

function onPrivateMessage({ sender, recipient }: PrivateMessage) {
  const other = sender.id === currentUser.value?.id ? recipient : sender;
  if (!privateUsers.value.some((user) => user.id === other.id)) privateUsers.value.push(other);
  if (sender.id === other.id && privateUser.value?.id !== other.id) {
    privateUnread.value[other.id] = (privateUnread.value[other.id] ?? 0) + 1;
  }
}

async function pickImage(event: Event) {
  const input = event.target as HTMLInputElement;
  const file = input.files?.[0];
  input.value = "";
  if (!file) return;
  chatError.value = "";
  try {
    image.value = await toJpeg(file);
  } catch {
    chatError.value = "Ce fichier n'est pas une image";
  }
}

function sendMessage() {
  const text = draft.value.trim();
  if ((!text && !image.value) || sending.value) return;
  setTyping(false);
  sending.value = true;
  chatError.value = "";
  socket.emit("chat:send", text, image.value, (res: Ack) => {
    sending.value = false;
    if (res.ok) {
      draft.value = "";
      image.value = null;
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
  socket.on("private:message", onPrivateMessage);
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
  socket.off("private:message", onPrivateMessage);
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
            <button
              v-if="user.id !== currentUser?.id"
              class="cursor-pointer font-normal normal-case underline"
              :aria-label="`Écrire en privé à ${user.username}`"
              @click="openPrivateChat(user)"
            >
              Message privé
            </button>
          </li>
        </ul>
        <p v-if="banError" class="mt-3 text-sm font-semibold text-orange">{{ banError }}</p>
      </div>
    </section>

    <section class="card flex h-[560px] flex-col p-0">
      <div class="border-b-2 border-ink px-6 py-4">
        <h2 class="text-2xl">{{ privateUser ? `En privé avec ${privateUser.username}` : "Chat de la salle" }}</h2>
        <div v-if="privateUsers.length" class="mt-3 flex flex-wrap gap-2">
          <button class="badge cursor-pointer" :class="privateUser ? 'bg-white' : 'bg-yellow'" @click="openRoomChat">
            Salle
          </button>
          <button
            v-for="user in privateUsers"
            :key="user.id"
            class="badge cursor-pointer"
            :class="privateUser?.id === user.id ? 'bg-yellow' : 'bg-white'"
            @click="openPrivateChat(user)"
          >
            {{ user.username }}
            <span v-if="privateUnread[user.id]" class="rounded-full bg-orange px-1.5 text-white">
              {{ privateUnread[user.id] }}
            </span>
          </button>
        </div>
      </div>

      <PrivateChat v-if="privateUser" :key="privateUser.id" :user="privateUser" :connected="connected" />

      <template v-else>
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
              <ChatImage
                v-if="message.image"
                :data="message.image"
                :alt="`Image envoyée par ${message.user.username}`"
                class="mt-1 max-h-64 max-w-[85%] rounded-2xl border-2 border-ink"
                @load="scrollChatToBottom"
              />
              <p
                v-if="message.text"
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
          <div v-if="image" class="mb-3 flex items-center gap-3">
            <ChatImage :key="image.size" :data="image" alt="Image à envoyer" class="h-16 rounded-xl border-2 border-ink" />
            <button type="button" class="cursor-pointer text-sm underline" @click="image = null">Retirer</button>
          </div>
          <div class="flex gap-2">
            <label
              class="flex size-12 shrink-0 cursor-pointer items-center justify-center rounded-full border-2 border-ink bg-white focus-within:shadow-[3px_3px_0_var(--color-ink)]"
            >
              <span class="sr-only">Ajouter une image</span>
              <svg viewBox="0 0 24 24" class="size-5" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
                <rect x="3" y="4" width="18" height="16" rx="2" />
                <circle cx="8.5" cy="9.5" r="1.5" />
                <path d="m4 18 5-5 4 4 3-3 4 4" stroke-linejoin="round" />
              </svg>
              <input type="file" accept="image/*" class="sr-only" :disabled="!connected" @change="pickImage" />
            </label>
            <input
              v-model="draft"
              class="input"
              maxlength="500"
              placeholder="Votre message…"
              :disabled="!connected"
              @input="setTyping(draft.trim() !== '')"
            />
            <button class="btn-primary" :disabled="!connected || sending || (!draft.trim() && !image)">Envoyer</button>
          </div>
        </form>
      </template>
    </section>
  </div>
</template>
