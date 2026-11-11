<template>
    <div :class="isWide ? 'w-full p-5' : 'max-w-3xl p-5'">
        <header class="mb-4">
            <h1 class="text-2xl font-black tracking-tight text-gray-900 dark:text-neutral-100">Compras</h1>
            <p class="mt-1 text-sm text-gray-500 dark:text-neutral-400">
                Lo que consumes por semana, lo que ya tienes en casa y lo que falta comprar.
            </p>
        </header>

        <ShoppingTabs class="mb-5" />

        <router-view />
    </div>
</template>

<script lang="ts" setup>
import { computed } from "vue";
import { useRoute } from "vue-router";
import ShoppingTabs from "@/views/shopping/components/ShoppingTabs.vue";

const route = useRoute();
const isWide = computed(() => route.name === "shopping-menu");
</script>
