import { ref } from "vue";
import { onStreamEvent, onStreamOpen } from "./stream";

export type News = {
  id: number;
  title: string;
  content: string;
  createdAt: string;
};

export const newsList = ref<News[]>([]);

async function loadNews() {
  const res = await fetch("/api/news");
  if (res.ok) newsList.value = await res.json();
}

export async function publishNews(title: string, content: string) {
  const res = await fetch("/api/news", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ title, content }),
  });
  if (!res.ok) throw new Error((await res.json()).error ?? "Publication impossible");
}

onStreamOpen(loadNews);

onStreamEvent<News>("news", (news) => {
  newsList.value = [news, ...newsList.value.filter((item) => item.id !== news.id)];
});
