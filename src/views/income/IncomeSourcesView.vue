<template>
  <div class="min-w-0 space-y-4 p-4 md:p-6">
    <div class="card-lg flex flex-col gap-2 p-5 sm:flex-row sm:items-center sm:justify-between">
      <div>
        <h1 class="text-xl font-black tracking-tight text-gray-900 dark:text-neutral-50">Ingreso planificado</h1>
        <p class="mt-1 text-sm text-gray-500 dark:text-neutral-400">
          Define tus fuentes de ingreso y cuánto esperas ganar. Pareto usa esto como denominador de tus metas.
        </p>
      </div>
      <router-link :to="{ name: 'pareto' }" class="btn-outline min-h-[44px] justify-center text-sm">
        Volver a Pareto
      </router-link>
    </div>

    <IncomeSourceCreateForm @created="load" />

    <div v-if="loading" class="card p-6 text-center text-sm text-gray-500 dark:text-neutral-400">
      Cargando fuentes…
    </div>

    <div v-else-if="!sources.length" class="card p-8 text-center text-sm text-gray-500 dark:text-neutral-400">
      Todavía no definiste ninguna fuente de ingreso.
    </div>

    <div v-else class="space-y-3">
      <article v-for="source in sources" :key="source.id" class="card p-5">
        <div class="flex flex-wrap items-start justify-between gap-3">
          <div class="min-w-0">
            <div class="flex flex-wrap items-center gap-2">
              <h2 class="truncate text-base font-bold text-gray-900 dark:text-neutral-100">{{ source.name }}</h2>
              <span class="rounded-full bg-gray-100 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-gray-600 dark:bg-neutral-700 dark:text-neutral-300">
                {{ source.kind_label }}
              </span>
            </div>
            <p v-if="currentVersion(source)" class="mt-1 text-sm text-gray-500 dark:text-neutral-400">
              {{ formatCurrency(Number(currentVersion(source)!.amount)) }}
              <span class="text-gray-400">·</span>
              {{ currentVersion(source)!.effective_to ? `cerrada el ${monthLabel(currentVersion(source)!.effective_to!)}` : `desde ${monthLabel(currentVersion(source)!.effective_from)}` }}
            </p>
          </div>

          <div class="flex flex-wrap items-center gap-2">
            <button type="button" class="btn-outline min-h-[40px] px-3 text-xs" @click="startVersion(source)">
              Cambiar monto
            </button>
            <button type="button" class="btn-outline min-h-[40px] px-3 text-xs" @click="startClose(source)">
              Cerrar
            </button>
            <button type="button" class="min-h-[40px] rounded-xl border border-red-200 px-3 text-xs font-bold text-red-600 hover:bg-red-50 dark:border-red-900 dark:text-red-400 dark:hover:bg-red-900/20"
              @click="removeSource(source)">
              Eliminar
            </button>
          </div>
        </div>

        <IncomeSourceVersionForm v-if="versionSourceId === source.id" :source="source"
          @saved="onFormSaved" @cancel="versionSourceId = null" />

        <IncomeSourceCloseForm v-if="closeSourceId === source.id" :source="source"
          @saved="onFormSaved" @cancel="closeSourceId = null" />

        <details class="mt-4">
          <summary class="cursor-pointer text-xs font-bold uppercase tracking-wider text-gray-400">
            Historial de montos
          </summary>
          <ul class="mt-2 space-y-1">
            <li v-for="version in source.versions" :key="version.id"
              class="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-gray-50 px-3 py-2 text-xs dark:bg-neutral-900/40">
              <span class="font-bold text-gray-800 dark:text-neutral-200">{{ formatCurrency(Number(version.amount)) }}</span>
              <span class="text-gray-500 dark:text-neutral-400">
                {{ monthLabel(version.effective_from) }}
                <template v-if="version.effective_to"> → {{ monthLabel(version.effective_to) }}</template>
                <template v-else> → vigente</template>
              </span>
            </li>
          </ul>
        </details>
      </article>
    </div>
  </div>
</template>

<script lang="ts" setup>
import { onMounted, ref } from 'vue';
import Swal from 'sweetalert2';
import { useToast } from 'vue-toastification';
import IncomeSourceRepository from '@/repositories/IncomeSourceRepository';
import { formatCurrency } from '@/utils/formatters';
import IncomeSourceCreateForm from '@/views/income/components/IncomeSourceCreateForm.vue';
import IncomeSourceVersionForm from '@/views/income/components/IncomeSourceVersionForm.vue';
import IncomeSourceCloseForm from '@/views/income/components/IncomeSourceCloseForm.vue';
import { monthLabel } from '@/views/income/incomeMonth';
import type { IIncomeSource, IIncomeSourceVersion } from '@/interfaces/IIncomeSource';

const toast = useToast();

const sources = ref<IIncomeSource[]>([]);
const loading = ref(false);
const versionSourceId = ref<number | null>(null);
const closeSourceId = ref<number | null>(null);

const currentVersion = (source: IIncomeSource): IIncomeSourceVersion | null =>
  source.versions.length ? source.versions[source.versions.length - 1] : null;

const load = async () => {
  loading.value = true;
  try {
    const { data } = await IncomeSourceRepository.index();
    sources.value = data.data;
  } catch {
    toast.error('No pudimos cargar tus fuentes de ingreso');
  } finally {
    loading.value = false;
  }
};

const startVersion = (source: IIncomeSource) => {
  versionSourceId.value = source.id;
  closeSourceId.value = null;
};

const startClose = (source: IIncomeSource) => {
  closeSourceId.value = source.id;
  versionSourceId.value = null;
};

const onFormSaved = async () => {
  versionSourceId.value = null;
  closeSourceId.value = null;
  await load();
};

const removeSource = async (source: IIncomeSource) => {
  const result = await Swal.fire({
    title: '¿Eliminar fuente?',
    text: `Se borrará todo el historial de "${source.name}".`,
    icon: 'warning',
    showCancelButton: true,
    confirmButtonText: 'Eliminar',
    cancelButtonText: 'Cancelar'
  });

  if (!result.isConfirmed) return;

  try {
    await IncomeSourceRepository.remove(source.id);
    toast.success('Fuente eliminada');
    await load();
  } catch {
    toast.error('No pudimos eliminar la fuente');
  }
};

onMounted(load);
</script>
