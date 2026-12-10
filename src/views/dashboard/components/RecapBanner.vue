<template>
  <router-link v-if="recap && recap.has_data" :to="{ name: 'recap' }" class="block focus:outline-none">
    <Card size="lg" padding="md"
      class="flex items-center gap-4 transition-colors hover:border-action">
      <div class="text-4xl" aria-hidden="true">{{ recap.headline.emoji }}</div>
      <div class="min-w-0 flex-1">
        <p class="text-xs font-bold uppercase tracking-widest text-ink-faint">Tu {{ recap.year }} en Wajaycha</p>
        <p class="truncate text-lg font-extrabold tracking-tight text-ink">{{ recap.headline.title }}</p>
        <p class="truncate text-sm text-ink-soft">{{ recap.headline.text }}</p>
      </div>
      <span class="shrink-0 rounded-full bg-action-solid px-4 py-2 text-sm font-bold text-white">
        Ver recap
      </span>
    </Card>
  </router-link>
</template>

<script lang="ts" setup>
import { onMounted, ref } from "vue";
import Card from "@/components/Card.vue";
import RecapRepository from "@/repositories/RecapRepository";
import type { IAnnualRecap } from "@/interfaces/IRecap";

const recap = ref<IAnnualRecap | null>(null);

onMounted(async () => {
  try {
    const { data } = await RecapRepository.index();
    recap.value = data.recap;
  } catch {
    recap.value = null;
  }
});
</script>
