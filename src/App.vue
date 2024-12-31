<script setup lang="ts">
import MainLayout from "@/layouts/MainLayout.vue";
import { RouterView } from "vue-router";
</script>

<template>
  <MainLayout v-if="$route.meta.requireAuth">
    <template #main>
        <RouterView />
    </template>
  </MainLayout>
  <div v-else>
    <RouterView />
  </div>
</template>

<style scoped></style>
