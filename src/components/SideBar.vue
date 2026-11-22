<template>
  <!--
    Dos comportamientos en un solo elemento, separados por el breakpoint md:

    - Hasta md es un CAJÓN: ocupa 64 (w-64) y vive fuera de pantalla
      (-translate-x-full) hasta que el layout lo abre. En un teléfono no hay
      hover, así que un riel que solo se ensancha al pasar el mouse dejaba la
      navegación en íconos sin etiqueta y sin forma de leerla.
    - Desde md vuelve a ser el RIEL de siempre: fijo, visible, angosto, y se
      ensancha con el hover.
  -->
  <aside
    id="app-sidebar"
    @mouseenter="isHovered = true"
    @mouseleave="isHovered = false"
    :class="[
      'fixed top-0 left-0 z-dropdown h-screen w-64 bg-surface-raised transition-all duration-300',
      isDrawerOpen ? 'translate-x-0' : '-translate-x-full',
      'md:translate-x-0',
      isHovered ? 'md:w-64' : 'md:w-16',
    ]"
    aria-label="Sidebar"
    class="bg-surface-raised hover:shadow-lg transition-all border border-r-2 border-line"
  >
    <div class="h-full px-3 py-4 flex flex-col">
      <div class="mb-8 flex items-center gap-2">
        <a href="#" class="flex-1 flex items-center justify-center text-action-strong font-black text-2xl tracking-tighter">
          {{ showLabels ? 'WAJAYCHA' : 'WJ' }}
        </a>
        <!--
          La cortina del layout ya cierra el cajón, pero un objetivo táctil
          explícito no se descubre por accidente. Solo existe donde el cajón
          existe: desde md el sidebar no se cierra nunca.
        -->
        <button
          type="button"
          class="md:hidden p-2 rounded-lg text-ink-faint hover:text-ink-muted hover:bg-surface-hover hover:bg-surface-hover transition-colors focus:ring-2 focus:ring-action"
          aria-label="Cerrar menú"
          @click="emits('close')"
        >
          <v-icon name="hi-x" />
        </button>
      </div>

      <ul class="space-y-2 font-medium flex-1">
        <li v-for="(item, index) in routes" :key="index">
          <!--
            Navegar deja el cajón tapando la pantalla a la que acabás de llegar,
            así que cada link lo cierra. En escritorio no cambia nada: ahí el
            cajón nunca está abierto.
          -->
          <router-link
            :to="{ name: `${item.route}` }"
            class="flex items-center p-2 text-ink-soft rounded-2xl hover:bg-surface-hover hover:bg-surface-hover group transition-all"
            exact-active-class="custom-exact-active"
            @click="emits('close')"
          >
            <v-icon :name="item.icon" scale="1.1" />
            <span v-if="showLabels" class="flex-1 ms-3 font-bold text-sm tracking-tight overflow-hidden text-ellipsis">
              {{ item.name }}
            </span>
          </router-link>
        </li>
      </ul>

      <!--
        El selector de tema vive acá y no en una pantalla de ajustes que no
        existe. Se ve igual con el riel angosto que con el cajón abierto: los
        tres botones se apilan solos cuando no entran en fila.
      -->
      <div class="mt-auto pt-4 border-t border-line-soft">
        <ThemeToggle />
      </div>

      <!-- Profile Section -->
      <div class="pt-4 border-t border-line-soft">
        <div v-if="auth" class="flex flex-col gap-2">
            <div class="card flex items-center gap-3 p-2">
                <div class="w-10 h-10 rounded-xl bg-action/10 flex items-center justify-center text-action-strong shrink-0">
                    <v-icon name="fa-user" />
                </div>
                <div v-if="showLabels" class="flex flex-col min-w-0">
                    <span class="text-sm font-bold text-ink truncate">{{ auth.user.name }}</span>
                    <span class="text-2xs text-ink-muted truncate">{{ auth.user.email }}</span>
                </div>
            </div>

            <button v-if="showLabels" @click="logout"
                class="flex items-center gap-3 p-2 w-full text-danger hover:bg-danger/10 rounded-xl transition-all font-bold text-xs uppercase tracking-widest mt-1">
                <v-icon name="hi-logout" scale="0.9" />
                <span>Cerrar sesión</span>
            </button>
            <button v-else @click="logout" class="p-3 text-danger hover:bg-danger/10 rounded-xl flex justify-center" title="Cerrar sesión" aria-label="Cerrar sesión">
                <v-icon name="hi-logout" scale="1.1" />
            </button>
        </div>
      </div>
    </div>
  </aside>
</template>

<script setup lang="ts">
import { computed, ref, watch } from "vue";
import ThemeToggle from "@/components/ThemeToggle.vue";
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

const props = withDefaults(defineProps<{
  /** Abierto solo importa hasta md: desde ahí el riel se ve siempre. */
  isDrawerOpen?: boolean;
}>(), { isDrawerOpen: false });

const emits = defineEmits<{
  /**
   * El ancho del riel cambió. Lleva el valor en vez de avisar a secas: el
   * layout necesita SINCRONIZAR su margen, y si lo alterna con cada aviso
   * cualquier evento perdido lo deja invertido para siempre.
   */
  (e: 'update-expanded', isExpanded: boolean): void;
  (e: 'close'): void;
}>();

const isHovered = ref(false);

/**
 * Las etiquetas se muestran cuando hay ancho para ellas, y hay dos motivos
 * distintos por los que puede haberlo: el hover en escritorio o el cajón
 * abierto en móvil.
 *
 * Se resuelve con `v-if` y no escondiéndolas con una clase de Tailwind a
 * propósito. jsdom no evalúa CSS, así que una etiqueta "oculta" por clase
 * seguiría estando en el DOM y todas las aserciones de la suite sobre qué se
 * ve y qué no dejarían de significar algo.
 */
const showLabels = computed(() => props.isDrawerOpen || isHovered.value);

const routes = ref([
  { name: "Dashboard", route: "dashboard", icon: "ri-pie-chart-2-fill" },
  { name: "Pareto", route: "pareto", icon: "co-dropbox" },
  { name: "Ingreso", route: "income", icon: "gi-receive-money" },
  { name: "Categoria", route: "category", icon: "fa-boxes" },
  {
    name: "Movimientos",
    route: "transaction",
    icon: "la-money-bill-wave-alt-solid",
  },
  { name: "Importaciones", route: "import", icon: "hi-solid-cloud-upload" },
  { name: "Telegram", route: "telegram", icon: "ri-telegram-fill" },
  { name: "Duplicados", route: "duplicates", icon: "ri-file-copy-2-line" },
  { name: "Alimentación", route: "shopping", icon: "hi-shopping-cart" },
  { name: "Recurrentes", route: "recurring", icon: "hi-refresh" },
]);

watch(isHovered, (isExpanded) => {
  emits("update-expanded", isExpanded);
});
</script>

<style scoped>
/*
 * `bg-action-strong` y no `bg-action`: blanco sobre #2ECC71 da 2.1:1 y AA pide
 * 4.5:1. Es el item de menu ACTIVO, el que mas se lee de los ocho.
 */
.custom-exact-active {
  @apply bg-action-strong text-white shadow-lg;
}
</style>
