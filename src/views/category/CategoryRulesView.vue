<template>
  <div class="flex h-screen flex-col overflow-hidden bg-gray-50/50 p-4 dark:bg-neutral-900/50 md:p-6">
    <div class="mb-4 flex-shrink-0">
      <div class="card-lg flex flex-col gap-3 p-4">
        <!--
          Un modal no tiene dónde poner esto. Una pantalla sí, y en móvil es la
          salida que el usuario busca primero — antes que el «atrás» del
          sistema y mucho antes que una X en la esquina.
        -->
        <router-link
          :to="{ name: 'category' }"
          class="inline-flex w-fit items-center gap-2 py-2.5 text-sm font-medium text-gray-600 hover:text-primaryDeep dark:text-neutral-300 dark:hover:text-primary">
          <v-icon name="hi-chevron-left" scale="0.9" />
          Volver a categorías
        </router-link>

        <div>
          <h1 class="text-2xl font-extrabold tracking-tight text-gray-900 dark:text-neutral-50">Reglas</h1>
          <p class="mt-1 text-sm text-gray-500 dark:text-neutral-400">
            <span v-if="loadingCategory">Cargando la categoría…</span>
            <span v-else-if="categoryName">Lo que se archiva automáticamente en «{{ categoryName }}».</span>
            <span v-else>Lo que se archiva automáticamente en esta categoría.</span>
          </p>
        </div>
      </div>
    </div>

    <div class="card-lg flex min-h-0 flex-1 flex-col overflow-hidden p-4">
      <!--
        `tablist` de verdad y no botones con `aria-current="page"`: eso último
        le dice a un lector de pantalla «este es el enlace de la página
        actual», que no es lo que pasa acá. Con los roles correctos anuncia
        «pestaña 1 de 2, seleccionada».
      -->
      <div role="tablist" aria-label="Reglas de la categoría" class="flex flex-shrink-0 gap-2">
        <button
          v-for="tab in TABS"
          :key="tab.key"
          role="tab"
          type="button"
          :aria-selected="currentTab === tab.key"
          :class="currentTab === tab.key
            ? 'border-primaryDeep bg-primaryDeep text-white'
            : 'border-gray-200 text-gray-600 hover:bg-gray-50 dark:border-neutral-700 dark:text-neutral-300 dark:hover:bg-neutral-700/50'"
          class="min-h-[44px] flex-1 rounded-xl border px-3 text-sm font-medium transition-colors sm:flex-none"
          @click="currentTab = tab.key">
          {{ tab.label }}
        </button>
      </div>

      <div class="mt-4 min-h-0 flex-1 overflow-auto">
        <Table :key="currentTab" ref="tableRef" :fields="FIELDS" :fetch-data="fetchRows">
          <template #cell(actions)="{ row }">
            <div class="flex gap-4">
              <button
                v-if="currentTab === 'suggestion'"
                type="button"
                class="p-2 -m-2"
                :aria-label="`Agregar la regla ${row.description}`"
                @click.prevent="syncRule(row)">
                <v-icon fill="green" name="ri-checkbox-circle-line" />
              </button>
              <button
                v-else
                type="button"
                class="p-2 -m-2"
                :aria-label="`Eliminar la regla ${row.description}`"
                @click.prevent="toast.info('Funcionalidad en desarrollo')">
                <v-icon fill="red" name="fa-trash-alt" />
              </button>
            </div>
          </template>
        </Table>
      </div>
    </div>
  </div>
</template>

<script lang="ts" setup>
import { computed, onMounted, ref, type ComponentPublicInstance } from "vue";
import { useRoute } from "vue-router";
import { useToast } from "vue-toastification";
import Table from "@/components/TablePaginate.vue";
import type TablePaginate from "@/components/TablePaginate.vue";
import CategoryRepository from "@/repositories/CategoryRepository";
import type { ICategory } from "@/interfaces/ICategory";

const route = useRoute();
const toast = useToast();

const categoryId = computed(() => Number(route.params.id));

const TABS = [
  { key: "assigned", label: "Reglas asignadas" },
  { key: "suggestion", label: "Sugerencias" },
] as const;

const FIELDS = [
  { name: "Descripcion", key: "description" },
  { name: "Acciones", key: "actions" },
];

const currentTab = ref<(typeof TABS)[number]["key"]>("assigned");
const tableRef = ref<ComponentPublicInstance<typeof TablePaginate> | null>(null);

const categoryName = ref("");
const loadingCategory = ref(false);

/**
 * El nombre es lo único que esta pantalla necesita de la categoría, y sirve
 * para que el usuario sepa sobre cuál está mirando reglas. Si falla, la
 * pantalla se sostiene igual con el texto genérico: no vale la pena un error
 * a pantalla completa por un encabezado.
 */
onMounted(async () => {
  loadingCategory.value = true;
  try {
    const { data } = await CategoryRepository.show(categoryId.value);
    categoryName.value = (data as ICategory).name ?? "";
  } catch {
    categoryName.value = "";
  } finally {
    loadingCategory.value = false;
  }
});

/**
 * La página vacía que se devuelve cuando la petición falla.
 *
 * No es cosmético: `TablePaginate` asigna lo que reciba a su estado y lee
 * `data.data.length` al renderizar. Devolver `undefined` —que es lo que hacía
 * el `catch` del modal viejo, sin `return`— lo hace explotar al pintar, así
 * que un error de red dejaba la pantalla rota además del aviso.
 */
const emptyPage = (perPage: number) => ({
  from: 0,
  to: 0,
  current_page: 1,
  data: [],
  total: 0,
  per_page: perPage,
  last_page: 1,
});

const fetchRows = async (ctx = { per_page: 10, page: 1 }) => {
  const params = { per_page: ctx.per_page, page: ctx.page, category_id: categoryId.value };

  try {
    const { data } =
      currentTab.value === "assigned"
        ? await CategoryRepository.getRules(categoryId.value, params)
        : await CategoryRepository.getSuggestions(categoryId.value, params);
    return data;
  } catch {
    toast.error(
      currentTab.value === "assigned"
        ? "Error al obtener las reglas asignadas"
        : "Error al obtener las sugerencias de reglas",
      { timeout: 2000 }
    );
    return emptyPage(ctx.per_page);
  }
};

const syncRule = async (rule: { id: number }) => {
  try {
    await CategoryRepository.syncRule(categoryId.value, { detail_id: rule.id });
    toast.success("Regla sincronizada exitosamente", { timeout: 2000 });
    tableRef.value?.refresh();
  } catch {
    toast.error("Error al sincronizar la regla", { timeout: 2000 });
  }
};
</script>
