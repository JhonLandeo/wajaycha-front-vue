<template>
    <div class="w-full p-4 md:p-6">
        <nav aria-label="Secciones de Alimentación"
            class="mb-4 flex flex-wrap gap-1 rounded-2xl border border-line-soft bg-surface p-1">
            <router-link :to="{ name: 'shopping' }" :aria-current="isActive('shopping') ? 'page' : undefined"
                class="inline-flex min-h-11 items-center justify-center rounded-xl px-3 text-sm font-bold transition-colors"
                :class="isActive('shopping') ? 'bg-action/10 text-action-strong' : 'text-ink-muted hover:bg-surface-hover hover:text-ink'">
                Hoy
            </router-link>
            <router-link :to="{ name: 'shopping-menu' }" :aria-current="isActive('shopping-menu') ? 'page' : undefined"
                class="inline-flex min-h-11 items-center justify-center rounded-xl px-3 text-sm font-bold transition-colors"
                :class="isActive('shopping-menu') ? 'bg-action/10 text-action-strong' : 'text-ink-muted hover:bg-surface-hover hover:text-ink'">
                Semana
            </router-link>
            <router-link :to="{ name: 'shopping-compra' }" :aria-current="isActive('shopping-compra') ? 'page' : undefined"
                class="inline-flex min-h-11 items-center justify-center rounded-xl px-3 text-sm font-bold transition-colors"
                :class="isActive('shopping-compra') ? 'bg-action/10 text-action-strong' : 'text-ink-muted hover:bg-surface-hover hover:text-ink'">
                Compra
            </router-link>
            <router-link :to="{ name: 'shopping-recipes' }" :aria-current="isCocina ? 'page' : undefined"
                class="inline-flex min-h-11 items-center justify-center rounded-xl px-3 text-sm font-bold transition-colors"
                :class="isCocina ? 'bg-action/10 text-action-strong' : 'text-ink-muted hover:bg-surface-hover hover:text-ink'">
                Cocina
            </router-link>
        </nav>

        <router-view />
    </div>
</template>

<script lang="ts" setup>
import { computed } from "vue";
import { useRoute } from "vue-router";

const route = useRoute();

const isActive = (name: string): boolean => route.name === name;

const isCocina = computed(() =>
    ["shopping-recipes", "shopping-pantry", "shopping-habits"].includes(String(route.name))
);
</script>
