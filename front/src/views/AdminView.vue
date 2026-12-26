<script setup lang="ts">
import NewsFeed from "../components/NewsFeed.vue";
import NewsForm from "../components/NewsForm.vue";
</script>

<template>
  <section class="py-6 text-center">
    <p class="sticker bg-pink">Commissaire-priseur</p>
    <h1 class="mt-3 text-6xl sm:text-8xl">Espace admin</h1>
  </section>

  <div class="mt-6 grid items-start gap-6 lg:grid-cols-2">
    <NewsForm />
    <NewsFeed />
  </div>
</template>
