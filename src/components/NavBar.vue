<template>
  <nav class="bg-white border-gray-200 p-5">
    <div class="mx-auto py-4 relative">
      <!-- Contenedor principal con 'relative' para el posicionamiento -->
      <button type="button"
        class="text-sm absolute top-0 right-0 bg-gray-800 rounded-full focus:ring-4 focus:ring-gray-300"
        @click="toggleDropdown"
        id="user-menu-button"
        data-dropdown-toggle="user-dropdown"
        data-dropdown-placement="bottom">
        <span class="sr-only">Open user menu</span>
        <img class="w-8 h-8 rounded-full"
          src="https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcSdI5h6LZxis-xvMA-mioIFBUdBqrofceIn1A&s"
          alt="user photo" />
      </button>

      <!-- Menú desplegable, posicionado absolutamente en la parte superior derecha -->
      <div v-if="isOpen" class="absolute top-0 right-0 z-50 my-10 text-base list-none bg-white divide-y divide-gray-100 rounded-lg shadow"
        id="user-dropdown">
        <div class="px-4 py-3">
          <span class="block text-sm text-gray-900">{{ auth.user.name }}</span>
          <span class="block text-sm text-gray-500 truncate">{{ auth.user.email }}</span>
        </div>
        <ul class="py-2" aria-labelledby="user-menu-button">
          <li>
            <a href="#" class="block px-4 py-2 text-sm text-gray-700 hover:bg-gray-100">Dashboard</a>
          </li>
          <li>
            <a href="#" class="block px-4 py-2 text-sm text-gray-700 hover:bg-gray-100">Settings</a>
          </li>
          <li>
            <a href="#" class="block px-4 py-2 text-sm text-gray-700 hover:bg-gray-100">Earnings</a>
          </li>
          <li>
            <a href="#" class="block px-4 py-2 text-sm text-gray-700 hover:bg-gray-100">Sign out</a>
          </li>
        </ul>
      </div>
    </div>
  </nav>
</template>

<script setup lang="ts">
import { ref, onMounted, onBeforeUnmount } from 'vue';
import { useAuthStore } from "@/stores/auth";
import { storeToRefs } from 'pinia';
const store = useAuthStore();
const { auth } = storeToRefs(store)

const isOpen = ref(false);

const toggleDropdown = () => {
  isOpen.value = !isOpen.value;
};

const handleClickOutside = (event: MouseEvent) => {
  const button = document.getElementById('user-menu-button');
  const dropdown = document.getElementById('user-dropdown');

  if (button && !button.contains(event.target as Node) && dropdown && !dropdown.contains(event.target as Node)) {
    isOpen.value = false;
  }
};

onMounted(() => {
  document.addEventListener('click', handleClickOutside);
});

onBeforeUnmount(() => {
  document.removeEventListener('click', handleClickOutside);
});
</script>

<style scoped>
</style>
