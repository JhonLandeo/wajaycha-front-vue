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

    <form class="card p-5" @submit.prevent="createSource">
      <h2 class="text-sm font-bold uppercase tracking-wider text-gray-500 dark:text-neutral-400">Agregar fuente</h2>

      <div class="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2">
        <div>
          <label for="income-name" class="mb-1.5 block text-sm font-semibold text-gray-700 dark:text-neutral-300">Nombre</label>
          <input id="income-name" v-model="newSource.name" type="text" maxlength="120" placeholder="Sueldo, Negocio, Freelance"
            class="form-input min-h-[44px] w-full rounded-xl text-sm" :class="{ 'border-red-500': formErrors.name }" />
          <p v-if="formErrors.name" class="mt-1 text-xs text-red-500">{{ formErrors.name }}</p>
        </div>

        <div>
          <label for="income-kind" class="mb-1.5 block text-sm font-semibold text-gray-700 dark:text-neutral-300">Tipo</label>
          <BaseSelect v-model="newSource.kind" :options="kindOptions" input-id="income-kind" class="w-full"
            aria-label="Tipo de fuente" />
        </div>

        <div>
          <label for="income-amount" class="mb-1.5 block text-sm font-semibold text-gray-700 dark:text-neutral-300">Monto mensual</label>
          <input id="income-amount" v-model.number="newSource.amount" type="number" inputmode="decimal" step="0.01"
            placeholder="3416.00" class="form-input min-h-[44px] w-full rounded-xl text-sm tabular-nums"
            :class="{ 'border-red-500': formErrors.amount }" />
          <p v-if="formErrors.amount" class="mt-1 text-xs text-red-500">{{ formErrors.amount }}</p>
        </div>

        <div>
          <label for="income-from" class="mb-1.5 block text-sm font-semibold text-gray-700 dark:text-neutral-300">Vigente desde</label>
          <input id="income-from" v-model="newSource.effective_from" type="month"
            class="form-input min-h-[44px] w-full rounded-xl text-sm" :class="{ 'border-red-500': formErrors.effective_from }" />
          <p v-if="formErrors.effective_from" class="mt-1 text-xs text-red-500">{{ formErrors.effective_from }}</p>
        </div>
      </div>

      <button type="submit" class="btn-primary mt-4 min-h-[44px] w-full justify-center text-sm disabled:opacity-50"
        :disabled="creating">
        {{ creating ? 'Guardando…' : 'Agregar fuente' }}
      </button>
    </form>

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

        <form v-if="versionForm.sourceId === source.id" class="mt-4 grid grid-cols-1 gap-3 rounded-xl bg-gray-50 p-3 dark:bg-neutral-900/40 sm:grid-cols-2"
          @submit.prevent="submitVersion">
          <div>
            <label :for="`version-amount-${source.id}`" class="mb-1 block text-xs font-semibold text-gray-600 dark:text-neutral-300">Nuevo monto</label>
            <input :id="`version-amount-${source.id}`" v-model.number="versionForm.amount" type="number" step="0.01"
              class="form-input min-h-[40px] w-full rounded-xl text-sm" />
            <p v-if="versionErrors.amount" class="mt-1 text-xs text-red-500">{{ versionErrors.amount }}</p>
          </div>
          <div>
            <label :for="`version-from-${source.id}`" class="mb-1 block text-xs font-semibold text-gray-600 dark:text-neutral-300">Vigente desde</label>
            <input :id="`version-from-${source.id}`" v-model="versionForm.effective_from" type="month"
              class="form-input min-h-[40px] w-full rounded-xl text-sm" />
            <p v-if="versionErrors.effective_from" class="mt-1 text-xs text-red-500">{{ versionErrors.effective_from }}</p>
          </div>
          <div class="flex gap-2 sm:col-span-2">
            <button type="submit" class="btn-primary min-h-[40px] flex-1 justify-center text-xs" :disabled="savingVersion">
              {{ savingVersion ? 'Guardando…' : 'Guardar monto' }}
            </button>
            <button type="button" class="btn-outline min-h-[40px] flex-1 justify-center text-xs" @click="cancelVersion">
              Cancelar
            </button>
          </div>
        </form>

        <form v-if="closeForm.sourceId === source.id" class="mt-4 grid grid-cols-1 gap-3 rounded-xl bg-gray-50 p-3 dark:bg-neutral-900/40 sm:grid-cols-2"
          @submit.prevent="submitClose">
          <div>
            <label :for="`close-to-${source.id}`" class="mb-1 block text-xs font-semibold text-gray-600 dark:text-neutral-300">Cerrar al mes</label>
            <input :id="`close-to-${source.id}`" v-model="closeForm.effective_to" type="month"
              class="form-input min-h-[40px] w-full rounded-xl text-sm" />
            <p v-if="closeErrors.effective_to" class="mt-1 text-xs text-red-500">{{ closeErrors.effective_to }}</p>
          </div>
          <div class="flex items-end gap-2">
            <button type="submit" class="btn-primary min-h-[40px] flex-1 justify-center text-xs" :disabled="closing">
              {{ closing ? 'Cerrando…' : 'Confirmar cierre' }}
            </button>
            <button type="button" class="btn-outline min-h-[40px] flex-1 justify-center text-xs" @click="cancelClose">
              Cancelar
            </button>
          </div>
        </form>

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
import { onMounted, reactive, ref } from 'vue';
import Swal from 'sweetalert2';
import { useToast } from 'vue-toastification';
import BaseSelect from '@/components/BaseSelect.vue';
import IncomeSourceRepository from '@/repositories/IncomeSourceRepository';
import { formatCurrency } from '@/utils/formatters';
import { validationErrorsOf } from '@/utils/apiErrors';
import type {
  IIncomeSource,
  IIncomeSourceClosePayload,
  IncomeSourceKind,
  IIncomeSourcePayload,
  IIncomeSourceVersion,
  IIncomeSourceVersionPayload,
} from '@/interfaces/IIncomeSource';

const toast = useToast();

const MONTHS = [
  'Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio',
  'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'
];

const kindOptions: { value: IncomeSourceKind; label: string }[] = [
  { value: 'salary', label: 'Sueldo' },
  { value: 'business', label: 'Negocio' },
  { value: 'other', label: 'Otro' }
];

const sources = ref<IIncomeSource[]>([]);
const loading = ref(false);
const creating = ref(false);
const savingVersion = ref(false);
const closing = ref(false);

const formErrors = ref<Record<string, string>>({});
const versionErrors = ref<Record<string, string>>({});
const closeErrors = ref<Record<string, string>>({});

const newSource = reactive<IIncomeSourcePayload>({
  name: '',
  kind: 'salary',
  amount: 0,
  effective_from: currentMonth()
});

const versionForm = reactive<{ sourceId: number | null } & IIncomeSourceVersionPayload>({
  sourceId: null,
  amount: 0,
  effective_from: currentMonth()
});

const closeForm = reactive<{ sourceId: number | null } & IIncomeSourceClosePayload>({
  sourceId: null,
  effective_to: currentMonth()
});

const currentVersion = (source: IIncomeSource): IIncomeSourceVersion | null =>
  source.versions.length ? source.versions[source.versions.length - 1] : null;

function currentMonth(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
}

const monthLabel = (date: string): string => {
  const [year, month] = date.slice(0, 7).split('-').map(Number);
  return `${MONTHS[month - 1]} ${year}`;
};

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

const createSource = async () => {
  if (creating.value) return;

  creating.value = true;
  formErrors.value = {};

  try {
    await IncomeSourceRepository.store({ ...newSource });
    toast.success('Fuente agregada');
    newSource.name = '';
    newSource.amount = 0;
    newSource.effective_from = currentMonth();
    await load();
  } catch (error) {
    formErrors.value = validationErrorsOf(error);
    if (!Object.keys(formErrors.value).length) {
      toast.error('No pudimos agregar la fuente');
    }
  } finally {
    creating.value = false;
  }
};

const startVersion = (source: IIncomeSource) => {
  versionForm.sourceId = source.id;
  versionForm.amount = Number(currentVersion(source)?.amount ?? 0);
  versionForm.effective_from = currentMonth();
  versionErrors.value = {};
  closeForm.sourceId = null;
};

const cancelVersion = () => {
  versionForm.sourceId = null;
  versionErrors.value = {};
};

const submitVersion = async () => {
  if (!versionForm.sourceId || savingVersion.value) return;

  savingVersion.value = true;
  versionErrors.value = {};

  try {
    await IncomeSourceRepository.addVersion(versionForm.sourceId, {
      amount: versionForm.amount,
      effective_from: versionForm.effective_from
    });
    toast.success('Monto actualizado');
    versionForm.sourceId = null;
    await load();
  } catch (error) {
    versionErrors.value = validationErrorsOf(error);
    if (!Object.keys(versionErrors.value).length) {
      toast.error('No pudimos actualizar el monto');
    }
  } finally {
    savingVersion.value = false;
  }
};

const startClose = (source: IIncomeSource) => {
  closeForm.sourceId = source.id;
  closeForm.effective_to = currentMonth();
  closeErrors.value = {};
  versionForm.sourceId = null;
};

const cancelClose = () => {
  closeForm.sourceId = null;
  closeErrors.value = {};
};

const submitClose = async () => {
  if (!closeForm.sourceId || closing.value) return;

  closing.value = true;
  closeErrors.value = {};

  try {
    await IncomeSourceRepository.close(closeForm.sourceId, {
      effective_to: closeForm.effective_to
    });
    toast.success('Fuente cerrada');
    closeForm.sourceId = null;
    await load();
  } catch (error) {
    closeErrors.value = validationErrorsOf(error);
    if (!Object.keys(closeErrors.value).length) {
      toast.error('No pudimos cerrar la fuente');
    }
  } finally {
    closing.value = false;
  }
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
