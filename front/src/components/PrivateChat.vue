<script setup lang="ts">
import { nextTick, onMounted, onUnmounted, ref, watch } from "vue";
import { currentUser } from "../auth";
import { formatTime } from "../lots";
import { socket, type Ack } from "../socket";

export type PrivateUser = { id: number; username: string };

export type PrivateMessage = {
  id: number;
  text: string;
  createdAt: string;
  sender: PrivateUser;
  recipient: PrivateUser;
};

const props = defineProps<{ user: PrivateUser; connected: boolean }>();

const messages = ref<PrivateMessage[]>([]);
const draft = ref("");
const sending = ref(false);
const error = ref("");
const box = ref<HTMLElement | null>(null);

async function addMessages(added: PrivateMessage[]) {
  const byId = new Map([...messages.value, ...added].map((message) => [message.id, message]));
  messages.value = [...byId.values()].sort((a, b) => a.id - b.id);
  await nextTick();
  box.value?.scrollTo({ top: box.value.scrollHeight });
}

function loadHistory() {
  socket.emit("private:history", props.user.id, (res: Ack<{ messages: PrivateMessage[] }>) => {
    if (res.ok) addMessages(res.messages);
    else error.value = res.error;
  });
}

function onPrivateMessage(message: PrivateMessage) {
  if (message.sender.id === props.user.id || message.recipient.id === props.user.id) addMessages([message]);
}

function send() {
  const text = draft.value.trim();
  if (!text || sending.value) return;
  sending.value = true;
  error.value = "";
  socket.emit("private:send", props.user.id, text, (res: Ack) => {
    sending.value = false;
    if (res.ok) draft.value = "";
    else error.value = res.error;
  });
}

watch(
  () => props.connected,
  (connected) => {
    sending.value = false;
    if (connected) loadHistory();
  },
);

onMounted(() => {
  socket.on("private:message", onPrivateMessage);
  loadHistory();
});

onUnmounted(() => socket.off("private:message", onPrivateMessage));
</script>

<template>
  <div ref="box" class="flex-1 space-y-3 overflow-y-auto px-6 py-4">
    <p v-if="!messages.length" class="text-center text-sm text-muted">
      Seul {{ user.username }} verra vos messages.
    </p>
    <div
      v-for="message in messages"
      :key="message.id"
      class="flex flex-col"
      :class="message.sender.id === currentUser?.id ? 'items-end' : 'items-start'"
    >
      <p class="text-xs text-muted">
        <strong class="text-ink">{{ message.sender.username }}</strong> · {{ formatTime(message.createdAt) }}
      </p>
      <p
        class="mt-1 max-w-[85%] rounded-2xl border-2 border-ink px-3 py-2 text-sm break-words"
        :class="message.sender.id === currentUser?.id ? 'bg-yellow' : 'bg-white'"
      >
        {{ message.text }}
      </p>
    </div>
  </div>

  <form class="border-t-2 border-ink p-4" @submit.prevent="send">
    <p v-if="error" class="mb-2 text-sm font-semibold text-orange">{{ error }}</p>
    <div class="flex gap-2">
      <input
        v-model="draft"
        class="input"
        maxlength="500"
        :placeholder="`Message privé à ${user.username}…`"
        :disabled="!connected"
      />
      <button class="btn-primary" :disabled="!connected || sending || !draft.trim()">Envoyer</button>
    </div>
  </form>
</template>
