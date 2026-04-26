<template>
  <div class="flex min-h-screen bg-gray-50 dark:bg-neutral-900">
    <SideBar @update-expanded="isExpanded = !isExpanded" />
    
    <main :class="[
      'flex-1 flex flex-col transition-all duration-300 min-w-0',
      isExpanded ? 'ml-64' : 'ml-16'
    ]">
      <div class="px-6 py-2">
        <Breadcrumbs />
      </div>
      
      <div class="flex-1 overflow-hidden">
        <slot name="main"></slot>
      </div>
    </main>
  </div>
</template>
<script lang="ts" setup>
import SideBar from "@/components/SideBar.vue";
import Breadcrumbs from "@/components/Breadcrumbs.vue";

import { ref } from "vue";
const isExpanded = ref(false);
</script>
