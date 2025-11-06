<template>
  <aside
    @mouseenter="isExpanded = true"
    @mouseleave="isExpanded = false"
    :class="[
      'fixed top-0 left-0 z-40 h-screen bg-gray-50 transition-all duration-300',
      isExpanded ? 'w-64' : 'w-16',
    ]"
    aria-label="Sidebar"
    class="bg-secondary hover:shadow-lg transition-all border border-r-2"
  >
    <div class="h-full px-3 py-4 overflow-y-auto">
      <div class="mb-4">
        <a href="#" class="flex items-center justify-center text-primary font-extrabold text-2xl">
          <!-- <img
            src="@/assets/images/png/logo.png"
            alt="wajaychay"
            class="w-[50px] h-[50px]"
          /> -->
          {{ isExpanded ? 'WAJAYCHA' : 'WJ' }}
        </a>
      </div>
      <ul class="space-y-2 font-medium">
        <li v-for="(item, index) in routes" :key="index">
          <router-link
            :to="{ name: `${item.route}` }"
            class="flex items-center p-2 text-gray-900 rounded-lg hover:bg-gray-100 group"
            exact-active-class="custom-exact-active"
          >
            <v-icon :name="item.icon" />
            <span v-if="isExpanded" class="flex-1 ms-3 whitespace-nowrap font-semibold">
              {{ item.name }}
            </span>
          </router-link>
        </li>
      </ul>
    </div>
  </aside>
</template>

<script setup lang="ts">
import { ref, watch } from "vue";

const isExpanded = ref(false);

const routes = ref([
  { name: "Dashboard", route: "dashboard", icon: "ri-pie-chart-2-fill" },
  { name: "Pareto", route: "pareto", icon: "co-dropbox" },
  { name: "Categoria", route: "category", icon: "fa-boxes" },
  {
    name: "Movimientos",
    route: "transaction",
    icon: "la-money-bill-wave-alt-solid",
  },
  { name: "Importaciones", route: "import", icon: "hi-solid-cloud-upload" },
]);
const emits = defineEmits(["update-expanded"]);

watch(isExpanded, () => {
  emits("update-expanded");
});
</script>

<style scoped>
.custom-exact-active {
  @apply bg-primary text-white shadow-lg;
}
</style>
