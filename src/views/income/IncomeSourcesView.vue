<template>
  <div class="min-w-0 space-y-4 p-4 md:p-6">
    <Card size="lg" padding="none" class="flex flex-col gap-2 p-5 sm:flex-row sm:items-center sm:justify-between">
      <div>
        <h1 class="text-xl font-black tracking-tight text-ink">Ingreso planificado</h1>
        <p class="mt-1 text-sm text-ink-muted">
          Define tus fuentes de ingreso y cuánto esperas ganar. Pareto usa esto como denominador de tus metas.
        </p>
      </div>
      <router-link :to="{ name: 'pareto' }"
        class="inline-flex min-h-11 items-center justify-center rounded-2xl border border-line px-6 text-sm font-bold text-ink-soft hover:bg-surface-hover">
        Volver a Pareto
      </router-link>
    </Card>

    <IncomeSourceCreateForm @created="load" />

    <AsyncBoundary
      :loading="loading"
      :error="error"
      :empty="!sources.length"
      loading-text="Cargando fuentes…"
      empty-title="Todavía no definiste ninguna fuente de ingreso."
      @retry="load">
      <div class="space-y-3">
        <Card v-for="source in sources" :key="source.id" as="article" padding="none" class="p-5">
          <div class="flex flex-wrap items-start justify-between gap-3">
            <div class="min-w-0">
              <div class="flex flex-wrap items-center gap-2">
                <h2 class="truncate text-base font-bold text-ink">{{ source.name }}</h2>
                <Badge variant="neutral">
                  {{ source.kind_label }}
                </Badge>
              </div>
              <p v-if="currentVersion(source)" class="mt-1 text-sm text-ink-muted">
                {{ formatCurrency(Number(currentVersion(source)!.amount)) }}
                <span class="text-ink-faint">·</span>
                {{ currentVersion(source)!.effective_to ? `cerrada el ${monthLabel(currentVersion(source)!.effective_to!)}` : `desde ${monthLabel(currentVersion(source)!.effective_from)}` }}
              </p>
            </div>

            <div class="flex flex-wrap items-center gap-2">
              <Button variant="outline" size="sm" @click="startVersion(source)">
                Cambiar monto
              </Button>
              <Button variant="outline" size="sm" @click="startClose(source)">
                Cerrar
              </Button>
              <Button variant="danger-outline" size="sm" @click="requestDelete(source)">
                Eliminar
              </Button>
            </div>
          </div>

          <IncomeSourceVersionForm v-if="versionSourceId === source.id" :source="source"
            @saved="onFormSaved" @cancel="versionSourceId = null" />

          <IncomeSourceCloseForm v-if="closeSourceId === source.id" :source="source"
            @saved="onFormSaved" @cancel="closeSourceId = null" />

          <details class="mt-4">
            <summary class="cursor-pointer text-xs font-bold uppercase tracking-wider text-ink-faint">
              Historial de montos
            </summary>
            <ul class="mt-2 space-y-1">
              <li v-for="version in source.versions" :key="version.id"
                class="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-surface-raised px-3 py-2 text-xs">
                <span class="font-bold text-ink">{{ formatCurrency(Number(version.amount)) }}</span>
                <span class="text-ink-muted">
                  {{ monthLabel(version.effective_from) }}
                  <template v-if="version.effective_to"> → {{ monthLabel(version.effective_to) }}</template>
                  <template v-else> → vigente</template>
                </span>
              </li>
            </ul>
          </details>
        </Card>
      </div>
    </AsyncBoundary>
  </div>

  <ConfirmDialog
    v-model="confirmDeleteOpen"
    title="Eliminar fuente"
    :message="deleteMessage"
    confirm-text="Eliminar"
    :loading="deleting"
    @confirm="confirmDelete" />
</template>

<script lang="ts" setup>
import { computed, onMounted, ref } from 'vue';
import { useToast } from 'vue-toastification';
import AsyncBoundary from '@/components/AsyncBoundary.vue';
import Badge from '@/components/Badge.vue';
import Button from '@/components/Button.vue';
import Card from '@/components/Card.vue';
import ConfirmDialog from '@/components/ConfirmDialog.vue';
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
const error = ref<string | null>(null);
const versionSourceId = ref<number | null>(null);
const closeSourceId = ref<number | null>(null);

const pendingDelete = ref<IIncomeSource | null>(null);
const confirmDeleteOpen = ref(false);
const deleting = ref(false);

const deleteMessage = computed(() =>
  pendingDelete.value ? `Se borrará todo el historial de "${pendingDelete.value.name}".` : ''
);

const currentVersion = (source: IIncomeSource): IIncomeSourceVersion | null =>
  source.versions.length ? source.versions[source.versions.length - 1] : null;

const load = async () => {
  loading.value = true;
  error.value = null;
  try {
    const { data } = await IncomeSourceRepository.index();
    sources.value = data.data;
  } catch {
    error.value = 'No pudimos cargar tus fuentes de ingreso';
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

const requestDelete = (source: IIncomeSource) => {
  pendingDelete.value = source;
  confirmDeleteOpen.value = true;
};

const confirmDelete = async () => {
  const source = pendingDelete.value;
  if (!source) return;

  deleting.value = true;
  try {
    await IncomeSourceRepository.remove(source.id);
    toast.success('Fuente eliminada');
    await load();
  } catch {
    toast.error('No pudimos eliminar la fuente');
  } finally {
    deleting.value = false;
    confirmDeleteOpen.value = false;
    pendingDelete.value = null;
  }
};

onMounted(load);
</script>
