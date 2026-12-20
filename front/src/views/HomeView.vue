<script setup lang="ts">
import { currentUser } from "../auth";
</script>

<template>
  <section class="py-6 text-center">
    <p class="sticker">Ventes en direct</p>
    <h1 class="mt-3 text-6xl sm:text-8xl">Bonjour {{ currentUser?.username }}</h1>
    <p class="mx-auto mt-6 max-w-xl text-lg">
      Rejoignez une salle, discutez et faites vos offres en temps réel.
    </p>
  </section>
</template>
