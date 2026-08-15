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
    <div class="h-full px-3 py-4 flex flex-col">
      <div class="mb-8">
        <a href="#" class="flex items-center justify-center text-primary font-black text-2xl tracking-tighter">
          {{ isExpanded ? 'WAJAYCHA' : 'WJ' }}
        </a>
      </div>

      <ul class="space-y-2 font-medium flex-1">
        <li v-for="(item, index) in routes" :key="index">
          <router-link
            :to="{ name: `${item.route}` }"
            class="flex items-center p-2 text-gray-900 dark:text-neutral-300 rounded-2xl hover:bg-gray-100 dark:hover:bg-neutral-800 group transition-all"
            exact-active-class="custom-exact-active"
          >
            <v-icon :name="item.icon" scale="1.1" />
            <span v-if="isExpanded" class="flex-1 ms-3 font-bold text-sm tracking-tight overflow-hidden text-ellipsis">
              {{ item.name }}
            </span>
          </router-link>
        </li>
      </ul>

      <!-- Profile Section -->
      <div class="mt-auto pt-4 border-t border-gray-100 dark:border-neutral-800">
        <div v-if="auth" class="flex flex-col gap-2">
            <div class="flex items-center gap-3 p-2 rounded-2xl bg-white dark:bg-neutral-800 shadow-sm border border-gray-100 dark:border-neutral-700">
                <div class="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center text-primary shrink-0">
                    <v-icon name="fa-user" />
                </div>
                <div v-if="isExpanded" class="flex flex-col min-w-0">
                    <span class="text-sm font-bold text-gray-900 dark:text-neutral-100 truncate">{{ auth.user.name }}</span>
                    <span class="text-[10px] text-gray-500 truncate">{{ auth.user.email }}</span>
                </div>
            </div>
            
            <button v-if="isExpanded" @click="logout" 
                class="flex items-center gap-3 p-2 w-full text-red-500 hover:bg-red-50 dark:hover:bg-red-900/10 rounded-xl transition-all font-bold text-xs uppercase tracking-widest mt-1">
                <v-icon name="hi-logout" scale="0.9" />
                <span>Cerrar sesión</span>
            </button>
            <button v-else @click="logout" class="p-3 text-red-500 hover:bg-red-50 rounded-xl flex justify-center" title="Cerrar sesión">
                <v-icon name="hi-logout" scale="1.1" />
            </button>
        </div>
      </div>
    </div>
  </aside>
</template>

<script setup lang="ts">
import { ref, watch } from "vue";
import { useAuthStore } from "@/stores/auth";
import { storeToRefs } from 'pinia';
import AuthRepository from "@/repositories/AuthRepository";
import router from '@/router'

const store = useAuthStore();
const { auth } = storeToRefs(store)

const logout = async () => {
    await AuthRepository.logout();
    router.push({ name: 'login' })
}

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
  { name: "Telegram", route: "telegram", icon: "ri-telegram-fill" },
  { name: "Duplicados", route: "duplicates", icon: "ri-file-copy-2-line" },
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
