<template>
  <SideBar @update-expanded="isExpanded = !isExpanded" />
  <NavBar />
  <section :class="[
    'flex-1 transition-all duration-300',
    isExpanded ? 'ml-64' : 'ml-16'
  ]">
    <Breadcrumbs />
    <slot name="main"></slot>
  </section>
</template>
<script lang="ts" setup>
import SideBar from "@/components/SideBar.vue";
import NavBar from "@/components/NavBar.vue";
import Breadcrumbs from "@/components/Breadcrumbs.vue";

import { ref } from "vue";
const isExpanded = ref(false);
</script>
