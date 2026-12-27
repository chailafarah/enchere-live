<script setup lang="ts">
import { onUnmounted } from "vue";

const props = defineProps<{ data: ArrayBuffer | Blob; alt: string }>();

const url = URL.createObjectURL(new Blob([props.data], { type: "image/jpeg" }));
onUnmounted(() => URL.revokeObjectURL(url));
</script>

<template>
  <img :src="url" :alt="alt" />
</template>
