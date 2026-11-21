<template>
    <nav aria-label="Cocina" class="mb-4 flex flex-wrap gap-1">
        <router-link v-for="item in items" :key="item.name" :to="{ name: item.name }"
            :aria-current="route.name === item.name ? 'page' : undefined"
            class="inline-flex min-h-11 items-center justify-center rounded-xl px-3 text-sm font-bold transition-colors"
            :class="route.name === item.name ? 'bg-action/10 text-action-strong' : 'text-ink-muted hover:bg-surface-hover hover:text-ink'">
            {{ item.label }}
        </router-link>
    </nav>
</template>

<script lang="ts" setup>
import { useRoute } from "vue-router";

const route = useRoute();

const items = [
    { name: "shopping-recipes", label: "Recetario" },
    { name: "shopping-pantry", label: "Despensa" },
    { name: "shopping-habits", label: "Hábitos" }
] as const;
</script>
