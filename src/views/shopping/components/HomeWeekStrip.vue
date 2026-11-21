<template>
  <Card as="section" padding="md" aria-labelledby="week-strip-heading">
    <h2 id="week-strip-heading" class="text-sm font-bold text-ink">Esta semana</h2>
    <div class="mt-2 grid grid-cols-7 gap-1">
      <router-link v-for="day in days" :key="day.iso"
        :to="{ name: 'shopping-today', query: { date: day.iso } }"
        :aria-label="day.ariaLabel"
        class="flex min-h-11 flex-col items-center justify-center rounded-xl border px-1 text-center transition-colors"
        :class="day.isToday ? 'border-action bg-action/10 text-action-strong' : 'border-line-soft text-ink-muted hover:bg-surface-hover'">
        <span class="text-2xs font-bold uppercase">{{ day.label }}</span>
        <span class="mt-0.5 text-2xs font-bold tabular-nums">{{ day.planned }}</span>
      </router-link>
    </div>
  </Card>
</template>

<script lang="ts" setup>
import Card from "@/components/Card.vue";

interface WeekDay {
  iso: string;
  label: string;
  planned: number;
  isToday: boolean;
  ariaLabel: string;
}

defineProps<{ days: WeekDay[] }>();
</script>
