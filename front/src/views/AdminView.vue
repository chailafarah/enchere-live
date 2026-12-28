<script setup lang="ts">
import AdminDashboard from "../components/AdminDashboard.vue";
import LotForm from "../components/LotForm.vue";
import NewsFeed from "../components/NewsFeed.vue";
import NewsForm from "../components/NewsForm.vue";
</script>

<template>
  <h1 class="text-4xl font-black sm:text-5xl">Espace admin</h1>

  <AdminDashboard class="mt-6" />

  <div class="mt-6 grid items-start gap-6 lg:grid-cols-2">
    <LotForm />
    <div class="space-y-6">
      <NewsForm />
      <NewsFeed />
    </div>
  </div>
</template>
