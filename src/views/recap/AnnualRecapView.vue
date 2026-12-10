<template>
  <div class="min-w-0 p-4 md:p-6">
    <div class="mx-auto flex max-w-5xl flex-col gap-4">
      <div class="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
        <div>
          <p class="text-xs font-bold uppercase tracking-widest text-ink-faint">Recap</p>
          <h1 class="text-2xl font-extrabold tracking-tight text-ink">
            Tu año en Wajaycha
            <span v-if="recap?.in_progress" class="ml-2 align-middle text-xs font-bold uppercase tracking-widest text-action-strong">en vivo</span>
          </h1>
        </div>
        <div class="flex items-center gap-2">
          <BaseSelect v-if="yearOptions.length > 0" v-model="selectedYear" :options="yearOptions"
            class="w-32" aria-label="Elegir año" />
          <Button v-if="recap?.has_data" @click="shareCard">
            <template #leading><v-icon name="hi-solid-share" aria-hidden="true" /></template>
            Compartir
          </Button>
        </div>
      </div>

      <div v-if="loading" class="flex flex-col items-center gap-3 p-10">
        <div class="h-8 w-8 animate-spin rounded-full border-4 border-action-solid border-t-transparent"></div>
        <span class="font-medium text-ink-faint">Calculando tu año…</span>
      </div>

      <Card v-else-if="!recap || !recap.has_data" size="lg" padding="none" class="p-10">
        <EmptyState icon="hi-solid-search" :title="`No hay movimientos en ${selectedYear ?? 'ese año'}.`" />
      </Card>

      <template v-else>
        <!-- HISTORIA -->
        <Card size="lg" padding="md" class="relative flex min-h-[340px] flex-col justify-between overflow-hidden">
          <Transition name="recap-slide" mode="out-in">
            <div :key="currentSlide" class="flex flex-1 flex-col justify-center">
              <!-- 1. Portada -->
              <div v-if="currentSlide === 0" class="text-center">
                <p class="text-xs font-bold uppercase tracking-widest text-ink-faint">Wajaycha</p>
                <p class="mt-2 text-4xl font-black tracking-tight text-ink">{{ recap.year }}</p>
                <p class="mt-2 text-sm text-ink-soft">Tu año, de un vistazo.</p>
              </div>

              <!-- 2. Estado (el tipo del año, directo) -->
              <div v-else-if="currentSlide === 1" class="text-center">
                <div class="text-6xl" aria-hidden="true">{{ recap.headline.emoji }}</div>
                <h2 class="mt-3 text-2xl font-extrabold tracking-tight" :class="headlineColor">{{ recap.headline.title }}</h2>
                <p class="mt-2 text-sm text-ink-soft">{{ recap.headline.text }}</p>
                <p v-if="recap.primary"
                  class="mt-3 inline-flex items-center gap-1 rounded-full bg-surface-hover px-3 py-1 text-xs font-medium text-ink-soft">
                  También: {{ recap.primary.emoji }} {{ recap.primary.title }}
                </p>
              </div>

              <!-- 3. Resultado del año (héroe) -->
              <div v-else-if="currentSlide === 2" class="text-center">
                <p class="text-xs font-bold uppercase tracking-widest text-ink-faint">Resultado {{ recap.year }}</p>
                <p class="mt-2 text-5xl font-black tabular-nums tracking-tight" :class="recap.totals.result >= 0 ? 'text-success' : 'text-danger'">
                  {{ formatCurrency(recap.totals.result) }}
                </p>
                <p class="mt-2 text-sm text-ink-soft">
                  Ingresaste {{ formatCurrency(recap.totals.income) }} · consumiste {{ formatCurrency(recap.totals.consumption) }}
                </p>
                <p class="mt-3 inline-flex rounded-full px-3 py-1 text-sm font-bold"
                  :class="(recap.totals.savings_rate ?? 0) >= 0 ? 'bg-success/10 text-success' : 'bg-danger/10 text-danger'">
                  {{ savingsLabel(recap.totals.savings_rate) }} de tu ingreso
                </p>
              </div>

              <!-- 4. Qué cambió -->
              <div v-else-if="currentSlide === 3">
                <h2 class="text-lg font-extrabold tracking-tight text-ink">Qué cambió</h2>
                <p v-if="recap.previous" class="mt-1 text-xs text-ink-soft">Contra {{ recap.previous.year }}.</p>
                <ul v-if="recap.drivers.length > 0" class="mt-3 space-y-2.5">
                  <li v-for="driver in recap.drivers" :key="driver.name" class="flex items-center justify-between gap-3">
                    <span class="truncate text-sm font-medium text-ink">{{ driver.name }}</span>
                    <span class="shrink-0 text-sm font-bold tabular-nums" :class="driver.delta > 0 ? 'text-danger' : 'text-success'">
                      {{ driver.delta > 0 ? '+' : '−' }}{{ formatCurrency(Math.abs(driver.delta)) }}
                    </span>
                  </li>
                </ul>
                <p v-else class="mt-3 text-sm text-ink-soft">Sin cambios grandes contra el año anterior.</p>
              </div>

              <!-- 5. Plan -->
              <div v-else-if="currentSlide === 4">
                <h2 class="text-lg font-extrabold tracking-tight text-ink">Tu plan para {{ recap.year + 1 }}</h2>
                <ul v-if="recap.recommendations.length > 0" class="mt-3 space-y-3">
                  <li v-for="recommendation in recap.recommendations" :key="recommendation.key"
                    class="rounded-xl border border-line-soft bg-surface-raised/60 p-3">
                    <p class="flex items-center gap-2 text-sm font-bold text-ink">
                      <span aria-hidden="true">{{ recommendation.kind === 'fortaleza' ? '💪' : '🎯' }}</span>
                      {{ recommendation.title }}
                    </p>
                    <p class="mt-1 text-xs text-ink-soft">{{ recommendation.reason }}</p>
                    <p class="mt-1 text-xs font-medium text-action-strong">{{ recommendation.target }}</p>
                  </li>
                </ul>
                <p v-else class="mt-3 text-sm text-ink-soft">Nada urgente: seguí como venís.</p>
              </div>

              <!-- 6. Cierre -->
              <div v-else class="text-center">
                <p class="text-5xl" aria-hidden="true">{{ recap.primary?.emoji ?? '📊' }}</p>
                <h2 class="mt-3 text-2xl font-extrabold tracking-tight text-ink">Eso fue tu {{ recap.year }}</h2>
                <p class="mt-2 text-sm text-ink-soft">Guardalo… o compartilo.</p>
                <Button class="mt-4" @click="shareCard">Compartir mi {{ recap.year }}</Button>
              </div>
            </div>
          </Transition>

          <div class="mt-4 flex items-center justify-between">
            <button class="rounded-full px-3 py-1 text-sm font-medium text-ink-soft hover:text-action-strong disabled:opacity-40"
              :disabled="currentSlide === 0" @click="prevSlide">Atrás</button>
            <div class="flex gap-1.5" role="tablist" aria-label="Slides del recap">
              <button v-for="(_, index) in 6" :key="index" class="h-2 w-2 rounded-full transition-colors"
                :class="index === currentSlide ? 'bg-action-solid' : 'bg-line'"
                :aria-label="`Slide ${index + 1}`" @click="currentSlide = index" />
            </div>
            <button class="rounded-full px-3 py-1 text-sm font-medium text-ink-soft hover:text-action-strong disabled:opacity-40"
              :disabled="currentSlide === 5" @click="nextSlide">Siguiente</button>
          </div>
        </Card>

        <!-- TIPIFICACIÓN -->
        <Card class="border-l-4 border-action-solid p-4">
          <p class="text-sm font-bold" :class="headlineColor">{{ recap.headline.emoji }} {{ recap.headline.title }}</p>
          <p class="mt-1 text-sm text-ink-soft">{{ recap.headline.text }}</p>
        </Card>

        <!-- ANÁLISIS DEL COACH -->
        <Card v-if="recap.analysis.length > 0" padding="none" class="p-5">
          <h3 class="text-sm font-bold uppercase tracking-wide text-ink-faint">Análisis del coach</h3>
          <ul class="mt-3 space-y-4">
            <li v-for="block in recap.analysis" :key="block.lens">
              <p class="text-xs font-bold uppercase tracking-widest text-action-strong">{{ block.lens }}</p>
              <p class="text-sm font-semibold text-ink">{{ block.title }}</p>
              <p class="mt-0.5 text-sm text-ink-soft">{{ block.text }}</p>
            </li>
          </ul>
        </Card>

        <!-- TUS NÚMEROS -->
        <div class="grid grid-cols-2 gap-3 md:grid-cols-4">
          <Card class="p-4">
            <p class="text-xs font-semibold uppercase tracking-wide text-ink-faint">Resultado</p>
            <p class="mt-1 text-lg font-extrabold tabular-nums" :class="recap.totals.result >= 0 ? 'text-success' : 'text-danger'">
              {{ formatCurrency(recap.totals.result) }}
            </p>
          </Card>
          <Card class="p-4">
            <p class="text-xs font-semibold uppercase tracking-wide text-ink-faint">Ingresos</p>
            <p class="mt-1 text-lg font-extrabold tabular-nums text-ink">{{ formatCurrency(recap.totals.income) }}</p>
          </Card>
          <Card class="p-4">
            <p class="text-xs font-semibold uppercase tracking-wide text-ink-faint">Consumo</p>
            <p class="mt-1 text-lg font-extrabold tabular-nums text-ink">{{ formatCurrency(recap.totals.consumption) }}</p>
          </Card>
          <Card class="p-4">
            <p class="text-xs font-semibold uppercase tracking-wide text-ink-faint">Tasa de ahorro</p>
            <p class="mt-1 text-lg font-extrabold tabular-nums text-ink">{{ savingsLabel(recap.totals.savings_rate) }}</p>
          </Card>
        </div>
        <p class="text-xs text-ink-faint">
          Ahorro/inversión neto {{ formatCurrency(recap.totals.savings) }} ·
          pago de deuda {{ formatCurrency(recap.totals.debt) }} ·
          transferencias {{ formatCurrency(recap.totals.transfers) }}
        </p>

        <!-- TUS REGLAS -->
        <Card padding="none" class="p-5">
          <div class="flex items-center justify-between">
            <h3 class="text-sm font-bold uppercase tracking-wide text-ink-faint">Tus reglas</h3>
            <button v-if="!editingPlan" class="text-xs font-semibold text-action-strong hover:underline" @click="startEditPlan">Ajustar</button>
          </div>

          <ul class="mt-3 space-y-3">
            <li>
              <div class="flex items-baseline justify-between gap-2 text-sm">
                <span class="font-medium text-ink">Ahorro</span>
                <span class="font-bold tabular-nums" :class="recap.plan_progress.savings.met ? 'text-success' : 'text-danger'">
                  {{ pctLabel(recap.plan_progress.savings.actual_pct) }} / meta {{ recap.plan_progress.savings.target_pct }}%
                </span>
              </div>
              <div class="mt-1 h-2 w-full overflow-hidden rounded-full bg-surface-hover">
                <div class="h-full rounded-full" :class="recap.plan_progress.savings.met ? 'bg-success' : 'bg-danger'"
                  :style="{ width: clampPct(recap.plan_progress.savings.actual_pct) }"></div>
              </div>
              <p v-if="!recap.plan_progress.savings.met" class="mt-1 text-xs text-ink-faint">
                Te faltan ~{{ formatCurrency(recap.plan_progress.savings.gap_monthly) }}/mes para llegar.
              </p>
            </li>

            <li>
              <div class="flex items-baseline justify-between gap-2 text-sm">
                <span class="font-medium text-ink">Generosidad (regalos + donaciones)</span>
                <span class="font-bold tabular-nums" :class="recap.plan_progress.giving.met ? 'text-success' : 'text-danger'">
                  {{ recap.plan_progress.giving.actual_pct }}% / techo {{ recap.plan_progress.giving.cap_pct }}%
                </span>
              </div>
              <p v-if="!recap.plan_progress.giving.met" class="mt-1 text-xs text-ink-faint">
                Te pasaste {{ formatCurrency(recap.plan_progress.giving.over_amount) }} del techo.
              </p>
            </li>

            <li v-if="recap.plan_progress.enough">
              <div class="flex items-baseline justify-between gap-2 text-sm">
                <span class="font-medium text-ink">Tu "suficiente"</span>
                <span class="font-bold tabular-nums" :class="recap.plan_progress.enough.met ? 'text-success' : 'text-danger'">
                  {{ formatCurrency(recap.plan_progress.enough.avg_monthly) }} / {{ formatCurrency(recap.plan_progress.enough.enough_monthly) }}
                </span>
              </div>
              <p v-if="!recap.plan_progress.enough.met" class="mt-1 text-xs text-ink-faint">
                Consumís {{ formatCurrency(recap.plan_progress.enough.over_monthly) }}/mes por encima de tu número.
              </p>
            </li>

            <li>
              <div class="flex items-baseline justify-between gap-2 text-sm">
                <span class="font-medium text-ink">Colchón ({{ recap.plan_progress.emergency.months_target }} meses)</span>
                <span class="font-bold tabular-nums" :class="recap.plan_progress.emergency.met ? 'text-success' : 'text-ink-soft'">
                  <template v-if="recap.plan_progress.emergency.balance !== null">
                    {{ formatCurrency(recap.plan_progress.emergency.balance) }} / {{ formatCurrency(recap.plan_progress.emergency.target) }}
                  </template>
                  <template v-else>meta {{ formatCurrency(recap.plan_progress.emergency.target) }}</template>
                </span>
              </div>
              <div v-if="recap.plan_progress.emergency.progress_pct !== null" class="mt-1 h-2 w-full overflow-hidden rounded-full bg-surface-hover">
                <div class="h-full rounded-full" :class="recap.plan_progress.emergency.met ? 'bg-success' : 'bg-action-solid'"
                  :style="{ width: `${recap.plan_progress.emergency.progress_pct}%` }"></div>
              </div>
              <p v-else class="mt-1 text-xs text-ink-faint">Cargá tu colchón para medir el progreso.</p>
            </li>
          </ul>

          <div v-if="editingPlan" class="mt-4 grid grid-cols-2 gap-3 border-t border-line-soft pt-4">
            <label class="flex flex-col gap-1 text-xs font-medium text-ink-soft">
              "Suficiente" mensual (S/)
              <input v-model="planForm.enough_monthly" type="number" min="0" class="rounded-lg border border-line-soft bg-surface px-2 py-1 text-sm text-ink" />
            </label>
            <label class="flex flex-col gap-1 text-xs font-medium text-ink-soft">
              Meta de ahorro (%)
              <input v-model="planForm.savings_target_pct" type="number" min="0" max="100" class="rounded-lg border border-line-soft bg-surface px-2 py-1 text-sm text-ink" />
            </label>
            <label class="flex flex-col gap-1 text-xs font-medium text-ink-soft">
              Techo de generosidad (%)
              <input v-model="planForm.giving_cap_pct" type="number" min="0" max="100" class="rounded-lg border border-line-soft bg-surface px-2 py-1 text-sm text-ink" />
            </label>
            <label class="flex flex-col gap-1 text-xs font-medium text-ink-soft">
              Colchón (meses)
              <input v-model="planForm.emergency_months" type="number" min="0" max="24" class="rounded-lg border border-line-soft bg-surface px-2 py-1 text-sm text-ink" />
            </label>
            <label class="col-span-2 flex flex-col gap-1 text-xs font-medium text-ink-soft">
              Saldo actual del colchón (S/)
              <input v-model="planForm.emergency_fund_balance" type="number" min="0" class="rounded-lg border border-line-soft bg-surface px-2 py-1 text-sm text-ink" />
            </label>
            <div class="col-span-2 flex justify-end gap-2">
              <button class="rounded-full px-3 py-1 text-sm text-ink-soft" @click="editingPlan = false">Cancelar</button>
              <Button @click="savePlan">Guardar</Button>
            </div>
          </div>
        </Card>

        <div class="grid gap-4 md:grid-cols-2">

        <!-- QUÉ CAMBIÓ -->
        <Card v-if="recap.drivers.length > 0" padding="none" class="p-5">
          <h3 class="text-sm font-bold uppercase tracking-wide text-ink-faint">Qué cambió vs {{ recap.previous?.year ?? 'el año anterior' }}</h3>
          <ul class="mt-3 space-y-3">
            <li v-for="driver in recap.drivers" :key="driver.name">
              <div class="flex items-center justify-between gap-3">
                <span class="truncate text-sm font-medium text-ink">{{ driver.name }}</span>
                <span class="shrink-0 text-sm font-bold tabular-nums" :class="driver.delta > 0 ? 'text-danger' : 'text-success'">
                  {{ driver.delta > 0 ? '+' : '−' }}{{ formatCurrency(Math.abs(driver.delta)) }}
                </span>
              </div>
              <p class="text-xs text-ink-faint">{{ formatCurrency(driver.previous) }} → {{ formatCurrency(driver.current) }}</p>
            </li>
          </ul>
        </Card>

        <!-- FIJO VS FLEXIBLE -->
        <Card padding="none" class="p-5">
          <h3 class="text-sm font-bold uppercase tracking-wide text-ink-faint">Fijo vs flexible</h3>
          <div class="mt-3 flex h-3 w-full overflow-hidden rounded-full">
            <div class="h-full bg-action-solid" :style="{ width: `${recap.fixed_vs_flexible.fixed_share}%` }"></div>
            <div class="h-full bg-ink-faint/50" :style="{ width: `${recap.fixed_vs_flexible.flexible_share}%` }"></div>
          </div>
          <div class="mt-2 flex justify-between text-xs text-ink-soft">
            <span><span class="mr-1 inline-block h-2 w-2 rounded-full bg-action-solid align-middle"></span>Fijo − {{ formatCurrency(recap.fixed_vs_flexible.fixed) }} ({{ recap.fixed_vs_flexible.fixed_share }}%)</span>
            <span><span class="mr-1 inline-block h-2 w-2 rounded-full bg-ink-faint/50 align-middle"></span>Flexible − {{ formatCurrency(recap.fixed_vs_flexible.flexible) }} ({{ recap.fixed_vs_flexible.flexible_share }}%)</span>
          </div>
        </Card>

        </div>

        <!-- PLAN -->
        <Card v-if="recap.recommendations.length > 0" padding="none" class="p-5">
          <h3 class="text-sm font-bold uppercase tracking-wide text-ink-faint">Tu plan para {{ recap.year + 1 }}</h3>
          <ul class="mt-3 space-y-3">
            <li v-for="recommendation in recap.recommendations" :key="recommendation.key">
              <p class="text-sm font-semibold text-ink">
                {{ recommendation.kind === 'fortaleza' ? '💪' : '🎯' }} {{ recommendation.title }}
              </p>
              <p class="text-xs text-ink-soft">{{ recommendation.reason }}</p>
              <p class="mt-0.5 text-xs font-medium text-action-strong">{{ recommendation.target }}</p>
            </li>
          </ul>
        </Card>

        <div class="grid gap-4 md:grid-cols-2">

        <!-- EVOLUCIÓN -->
        <Card padding="none" class="p-5">
          <h3 class="text-sm font-bold uppercase tracking-wide text-ink-faint">Evolución</h3>
          <p class="mt-1 text-xs text-ink-soft">
            <span class="mr-1 inline-block h-2 w-2 rounded-full bg-success align-middle"></span> Ingresos
            <span class="ml-3 mr-1 inline-block h-2 w-2 rounded-full bg-danger align-middle"></span> Consumo
          </p>
          <ul class="mt-3 space-y-3">
            <li v-for="year in recap.yearly_comparison" :key="year.year">
              <div class="flex items-baseline justify-between gap-2 text-sm">
                <span class="font-bold text-ink">{{ year.year }}</span>
                <span class="text-xs" :class="year.result >= 0 ? 'text-success' : 'text-danger'">
                  {{ year.result >= 0 ? '+' : '' }}{{ formatCurrency(year.result) }}
                  <span v-if="year.is_partial" class="text-ink-faint">· parcial</span>
                </span>
              </div>
              <div class="mt-1 space-y-1">
                <div class="h-1.5 w-full overflow-hidden rounded-full bg-surface-hover">
                  <div class="h-full rounded-full bg-success" :style="{ width: seriesBar(year.income) }"></div>
                </div>
                <div class="h-1.5 w-full overflow-hidden rounded-full bg-surface-hover">
                  <div class="h-full rounded-full bg-danger" :style="{ width: seriesBar(year.consumption) }"></div>
                </div>
              </div>
            </li>
          </ul>
        </Card>

        <!-- DÓNDE SE FUE -->
        <Card padding="none" class="p-5">
          <h3 class="text-sm font-bold uppercase tracking-wide text-ink-faint">Dónde se fue tu consumo</h3>
          <ul class="mt-3 space-y-3">
            <li v-for="category in recap.top_categories" :key="category.id">
              <div class="flex items-baseline justify-between gap-3">
                <span class="truncate text-sm font-medium text-ink">{{ category.name }}</span>
                <span class="shrink-0 text-sm tabular-nums text-ink-soft">
                  {{ formatCurrency(category.amount) }} · {{ category.share }}%
                </span>
              </div>
              <div class="mt-1 h-2 w-full overflow-hidden rounded-full bg-surface-hover">
                <div class="h-full rounded-full bg-action-solid" :style="{ width: barWidth(category.share) }"></div>
              </div>
            </li>
          </ul>
        </Card>
        </div>
      </template>
    </div>
  </div>
</template>

<script lang="ts" setup>
import { computed, onMounted, ref, watch } from "vue";
import BaseSelect from "@/components/BaseSelect.vue";
import Button from "@/components/Button.vue";
import Card from "@/components/Card.vue";
import EmptyState from "@/components/EmptyState.vue";
import RecapRepository from "@/repositories/RecapRepository";
import FinancialPlanRepository from "@/repositories/FinancialPlanRepository";
import { formatCurrency } from "@/utils/formatters";
import type { IAnnualRecap } from "@/interfaces/IRecap";

const loading = ref(true);
const years = ref<number[]>([]);
const selectedYear = ref<number | null>(null);
const recap = ref<IAnnualRecap | null>(null);
const currentSlide = ref(0);
const editingPlan = ref(false);
const planForm = ref({
  enough_monthly: "",
  savings_target_pct: "",
  giving_cap_pct: "",
  emergency_months: "",
  emergency_fund_balance: "",
});

const SLIDES = 6;

const yearOptions = computed(() =>
  years.value.map((year) => ({ value: year as number | null, label: String(year) }))
);

const seriesMax = computed(() => {
  const values = recap.value?.yearly_comparison ?? [];
  return Math.max(1, ...values.flatMap((year) => [year.income, year.consumption]));
});

const headlineColor = computed(() => {
  const tone = recap.value?.headline?.tone;
  if (tone === "bad") return "text-danger";
  if (tone === "good") return "text-success";
  return "text-ink";
});

async function loadYear(year: number) {
  loading.value = true;
  try {
    const { data } = await RecapRepository.show(year);
    recap.value = data as IAnnualRecap;
    currentSlide.value = 0;
  } catch {
    recap.value = null;
  } finally {
    loading.value = false;
  }
}

onMounted(async () => {
  try {
    const { data } = await RecapRepository.index();
    years.value = data.years ?? [];

    if (data.recap) {
      recap.value = data.recap;
      selectedYear.value = data.recap.year;
    } else if (years.value.length > 0) {
      selectedYear.value = years.value[0];
    }
  } catch {
    years.value = [];
    recap.value = null;
  } finally {
    loading.value = false;
  }
});

watch(selectedYear, (year) => {
  if (year !== null && year !== recap.value?.year) {
    loadYear(year);
  }
});

function prevSlide() {
  if (currentSlide.value > 0) currentSlide.value -= 1;
}

function nextSlide() {
  if (currentSlide.value < SLIDES - 1) currentSlide.value += 1;
}

function barWidth(share: number): string {
  return `${Math.min(100, Math.round(share * 2))}%`;
}

function seriesBar(value: number): string {
  return `${Math.min(100, Math.round((value / seriesMax.value) * 100))}%`;
}

function savingsLabel(rate: number | null): string {
  if (rate === null) return "—";
  const normalized = Math.abs(rate) < 0.05 ? 0 : rate;
  return `${normalized}%`;
}

function pctLabel(value: number | null): string {
  if (value === null) return "—";
  return `${Math.abs(value) < 0.05 ? 0 : value}%`;
}

function clampPct(value: number | null): string {
  const clamped = Math.max(0, Math.min(100, value ?? 0));
  return `${clamped}%`;
}

function startEditPlan() {
  const plan = recap.value?.plan;
  if (!plan) return;
  planForm.value = {
    enough_monthly: plan.enough_monthly === null ? "" : String(plan.enough_monthly),
    savings_target_pct: String(plan.savings_target_pct),
    giving_cap_pct: String(plan.giving_cap_pct),
    emergency_months: String(plan.emergency_months),
    emergency_fund_balance: plan.emergency_fund_balance === null ? "" : String(plan.emergency_fund_balance),
  };
  editingPlan.value = true;
}

async function savePlan() {
  const numOrNull = (value: string): number | null => (value.trim() === "" ? null : Number(value));

  try {
    await FinancialPlanRepository.update({
      enough_monthly: numOrNull(planForm.value.enough_monthly),
      savings_target_pct: Number(planForm.value.savings_target_pct) || 0,
      giving_cap_pct: Number(planForm.value.giving_cap_pct) || 0,
      emergency_months: Number(planForm.value.emergency_months) || 0,
      emergency_fund_balance: numOrNull(planForm.value.emergency_fund_balance),
    });
    editingPlan.value = false;
    if (selectedYear.value !== null) await loadYear(selectedYear.value);
  } catch {
    // El interceptor global ya avisa del error.
  }
}

/**
 * La imagen para redes se dibuja en el cliente: sin nombres de personas ni
 * comercios. Solo el estado y el resultado del año.
 */
function shareCard() {
  const current = recap.value;
  if (!current) return;

  const canvas = document.createElement("canvas");
  canvas.width = 1080;
  canvas.height = 1350;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  const gradient = ctx.createLinearGradient(0, 0, 1080, 1350);
  gradient.addColorStop(0, "#0f172a");
  gradient.addColorStop(1, "#1e293b");
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 1080, 1350);

  ctx.fillStyle = "#e2e8f0";
  ctx.font = "bold 44px sans-serif";
  ctx.fillText(`Mi ${current.year} en Wajaycha`, 80, 140);

  ctx.font = "160px sans-serif";
  ctx.fillText(current.primary?.emoji ?? "📊", 80, 360);

  ctx.fillStyle = "#f8fafc";
  ctx.font = "bold 72px sans-serif";
  wrapText(ctx, current.primary?.title ?? "Mi año", 80, 500, 920, 84);

  ctx.fillStyle = "#cbd5e1";
  ctx.font = "40px sans-serif";
  wrapText(ctx, current.primary?.reason ?? "", 80, 700, 920, 54);

  ctx.fillStyle = current.totals.result >= 0 ? "#34d399" : "#f87171";
  ctx.font = "bold 64px sans-serif";
  ctx.fillText(`Resultado ${current.year}: ${formatCurrency(current.totals.result)}`, 80, 980);

  ctx.fillStyle = "#94a3b8";
  ctx.font = "42px sans-serif";
  ctx.fillText(`Ingresé ${formatCurrency(current.totals.income)} · consumí ${formatCurrency(current.totals.consumption)}`, 80, 1050);

  ctx.fillStyle = "#38bdf8";
  ctx.font = "bold 44px sans-serif";
  ctx.fillText(`Ahorro: ${savingsLabel(current.totals.savings_rate)} de mi ingreso`, 80, 1120);

  const nextGoal = current.recommendations.find((item) => item.kind === "ajuste") ?? current.recommendations[0];
  if (nextGoal) {
    ctx.fillStyle = "#fbbf24";
    ctx.font = "bold 38px sans-serif";
    wrapText(ctx, `Meta ${current.year + 1}: ${nextGoal.target}`, 80, 1210, 920, 48);
  }

  ctx.fillStyle = "#64748b";
  ctx.font = "36px sans-serif";
  ctx.fillText("wajaycha", 80, 1300);

  canvas.toBlob((blob) => {
    if (!blob) return;
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `wajaycha-${current.year}.png`;
    link.click();
    URL.revokeObjectURL(url);
  }, "image/png");
}

function wrapText(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, maxWidth: number, lineHeight: number) {
  const words = text.split(" ");
  let line = "";

  for (const word of words) {
    const test = line ? `${line} ${word}` : word;
    if (ctx.measureText(test).width > maxWidth && line) {
      ctx.fillText(line, x, y);
      line = word;
      y += lineHeight;
    } else {
      line = test;
    }
  }

  if (line) ctx.fillText(line, x, y);
}
</script>

<style scoped>
.recap-slide-enter-active,
.recap-slide-leave-active {
  transition: opacity 0.18s ease, transform 0.18s ease;
}
.recap-slide-enter-from {
  opacity: 0;
  transform: translateX(12px);
}
.recap-slide-leave-to {
  opacity: 0;
  transform: translateX(-12px);
}
</style>
