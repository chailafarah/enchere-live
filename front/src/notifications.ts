import { ref } from "vue";
import { currentUser } from "./auth";
import { onStreamEvent, onStreamOpen } from "./stream";

export type Notification = {
  id: number;
  text: string;
  read: boolean;
  createdAt: string;
};

export const notifications = ref<Notification[]>([]);
export const unread = ref(0);
export const toasts = ref<Notification[]>([]);

const TOAST_MS = 5000;

export async function loadNotifications() {
  if (!currentUser.value) {
    notifications.value = [];
    unread.value = 0;
    return;
  }
  const res = await fetch("/api/notifications");
  if (!res.ok) return;
  const data = await res.json();
  notifications.value = data.notifications;
  unread.value = data.unread;
}

export async function markAllRead() {
  if (unread.value === 0) return;
  unread.value = 0;
  notifications.value = notifications.value.map((n) => ({ ...n, read: true }));
  await fetch("/api/notifications/read", { method: "POST" });
}

onStreamOpen(loadNotifications);

onStreamEvent<Notification>("notification", (notification) => {
  notifications.value.unshift(notification);
  unread.value++;
  toasts.value.push(notification);
  setTimeout(() => {
    toasts.value = toasts.value.filter((t) => t.id !== notification.id);
  }, TOAST_MS);
});
