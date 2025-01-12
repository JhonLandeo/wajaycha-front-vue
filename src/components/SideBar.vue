<template>
  <aside
    @mouseenter="isExpanded = true"
    @mouseleave="isExpanded = false"
    :class="[
      'fixed top-0 left-0 z-40 h-screen bg-gray-50 transition-all duration-300',
      isExpanded ? 'w-64' : 'w-16'
    ]"
    aria-label="Sidebar"
  >
    <div class="h-full px-3 py-4 overflow-y-auto">
      <a href="#" class="flex items-center mb-5">
        <img
          v-lazy="{
            src: 'logo-wajaychay.png',
            loading: 'logo-wajaychay.png',
            error: 'logo-wajaychay.png'
          }"
          :class="[isExpanded ? 'h-6 me-3' : 'h-6 mx-auto']"
          alt="wajaychay"
        />
        <span
          v-if="isExpanded"
          class="self-center text-xl font-semibold whitespace-nowrap"
        >
          WAJAYCHAY
        </span>
      </a>
      <ul class="space-y-2 font-medium">
        <li v-for="(item, index) in routes" :key="index">
          <router-link
            :to="{ name: `${item.route}` }"
            class="flex items-center p-2 text-gray-900 rounded-lg hover:bg-gray-100 group"
            exact-active-class="custom-exact-active"
          >
            <v-icon :name="item.icon" />
            <span
              v-if="isExpanded"
              class="flex-1 ms-3 whitespace-nowrap"
            >
              {{ item.name }}
            </span>
          </router-link>
        </li>
      </ul>
    </div>
  </aside>
</template>

<script setup lang="ts">
import { ref, watch } from 'vue';

const isExpanded = ref(false);

const routes = ref([
  { name: 'Dashboard', route: 'dashboard', icon: 'ri-pie-chart-2-fill' },
  { name: 'Categoria', route: 'category', icon: 'co-dropbox' },
  { name: 'Sub Categoria', route: 'sub-category', icon: 'fa-boxes' },
  { name: 'Transaction', route: 'transaction', icon: 'la-money-bill-wave-alt-solid' },
  { name: 'Importaciones', route: 'import', icon: 'hi-solid-cloud-upload' }
]);
const emits = defineEmits(['update-expanded'])

watch(isExpanded, ()=>{
  emits('update-expanded')
})
</script>

<style scoped>
.custom-exact-active {
  background: #d2e6cc !important;
}
</style>
