<template>
  <div class="w-full p-3 md:p-4">
    <div class="mb-4 flex flex-wrap items-center gap-2">
      <h1 class="text-2xl font-black tracking-tight text-gray-900 dark:text-neutral-100">Menú semanal</h1>
      <span class="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-amber-700 dark:bg-amber-900/30 dark:text-amber-300">
        Prototipo
      </span>
    </div>

    <div class="mb-5 flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
      <div>
        <p class="text-sm text-gray-500 dark:text-neutral-400">
          Semana del 9 al 15 de noviembre · {{ people }} {{ people === 1 ? 'persona' : 'personas' }} · Compras el domingo
        </p>
        <p class="mt-1 text-xs text-gray-400">
          Datos de ejemplo. El prototipo no guarda cambios ni llama al backend.
        </p>
        <p v-if="suggestionMessage" class="mt-1 text-xs font-semibold text-primaryDeep dark:text-primary">
          {{ suggestionMessage }}
        </p>
        <div v-if="excludedItems.length" class="mt-1 flex flex-wrap items-center gap-1 text-[11px] text-gray-400">
          <span>No incluir:</span>
          <span v-for="item in excludedItems" :key="item"
            class="rounded-full bg-gray-100 px-2 py-0.5 font-semibold text-gray-500 dark:bg-neutral-700 dark:text-neutral-300">
            {{ item }}
          </span>
        </div>
      </div>
      <div class="flex flex-col gap-2 sm:flex-row">
        <button type="button" class="btn-outline min-h-[44px] justify-center gap-2 px-4 text-sm" @click="openSettings">
          <v-icon name="hi-adjustments" scale="0.8" aria-hidden="true" />
          Configurar
        </button>
        <button type="button" class="btn-primary min-h-[44px] justify-center gap-2 px-4 text-sm disabled:opacity-60"
          :disabled="suggesting" @click="suggestWeek">
          <v-icon name="hi-refresh" :class="{ 'animate-spin': suggesting }" scale="0.8" aria-hidden="true" />
          {{ suggesting ? 'Leyendo despensa…' : 'Regenerar semana' }}
        </button>
      </div>
    </div>

    <section class="card p-4" aria-label="Presupuesto de comida">
      <div class="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p class="text-[10px] font-bold uppercase tracking-wider text-gray-400">Presupuesto de comida</p>
          <p class="mt-1 text-sm font-semibold text-gray-900 dark:text-neutral-100">
            Mensual {{ formatMoney(monthlyBudget) }}
            <span class="font-normal text-gray-400">·</span>
            Gastado {{ formatMoney(monthlySpent) }}
            <span class="font-normal text-gray-400">·</span>
            Disponible {{ formatMoney(availableBudget) }}
          </p>
        </div>
        <div class="text-right">
          <p class="text-[10px] font-bold uppercase tracking-wider text-gray-400">Objetivo semanal</p>
          <p class="text-xl font-black tabular-nums text-gray-900 dark:text-neutral-100">{{ formatMoney(weeklyTarget) }}</p>
          <p class="text-[11px] text-gray-400">{{ shoppingDays }} domingos restantes</p>
        </div>
      </div>
      <p class="mt-2 text-[11px] text-gray-400">
        ({{ formatMoney(monthlyBudget) }} − {{ formatMoney(monthlySpent) }}) ÷ {{ shoppingDays }} =
        {{ formatMoney(weeklyTarget) }} · solo comida para casa
      </p>
    </section>

    <div class="mt-5 grid min-w-0 gap-4 lg:grid-cols-[minmax(0,1fr)_18rem] xl:grid-cols-[minmax(0,1fr)_19rem]">
      <div class="min-w-0">
        <div v-if="activeDayList.length === 0" class="card p-8 text-center text-sm text-gray-500 dark:text-neutral-400">
          No hay días activos. Abre “Configurar” para elegir qué días quieres planificar.
        </div>

        <div v-else class="grid min-w-0 gap-4 sm:grid-cols-2 xl:grid-cols-3">
          <article v-for="day in activeDayList" :key="day.key" class="card overflow-hidden">
            <header class="flex items-center justify-between gap-3 border-b border-gray-100 px-4 py-2.5 dark:border-neutral-700">
              <div>
                <p class="text-[10px] font-bold uppercase tracking-wider text-gray-400">{{ day.weekday }}</p>
                <p class="text-sm font-black text-gray-900 dark:text-neutral-100">{{ day.dayNumber }} nov</p>
              </div>
              <p class="text-xs font-bold tabular-nums text-gray-400">{{ formatMoney(dayCost(day)) }}</p>
            </header>

            <div v-if="activeMealList.length === 0" class="p-4 text-xs text-gray-400">
              Sin comidas activas.
            </div>

            <div v-else class="divide-y divide-gray-100 dark:divide-neutral-700">
              <div v-for="mealKey in activeMealList" :key="mealKey" class="flex items-start gap-3 px-4 py-3">
                <span class="mt-1.5 h-2 w-2 shrink-0 rounded-full" :class="mealMeta[mealKey].dot"></span>
                <div class="min-w-0 flex-1">
                  <div class="flex flex-wrap items-center gap-1.5">
                    <p class="text-[9px] font-bold uppercase tracking-wider text-gray-400">{{ mealMeta[mealKey].label }}</p>
                    <span v-if="day.meals[mealKey].leftover"
                      class="rounded-full bg-amber-100 px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wide text-amber-700 dark:bg-amber-900/30 dark:text-amber-300">
                      Sobras
                    </span>
                    <span v-else-if="day.meals[mealKey].cookDouble"
                      class="rounded-full bg-primary/10 px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wide text-primaryDeep dark:text-primary">
                      Cocina {{ people * 2 }}
                    </span>
                    <span v-if="day.meals[mealKey].pantry"
                      class="rounded-full bg-emerald-50 px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wide text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-300">
                      Despensa
                    </span>
                    <span v-if="day.meals[mealKey].custom"
                      class="rounded-full bg-sky-50 px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wide text-sky-700 dark:bg-sky-900/30 dark:text-sky-300">
                      Propia
                    </span>
                  </div>
                  <p class="mt-0.5 text-sm font-semibold leading-snug"
                    :class="day.meals[mealKey].out ? 'text-gray-400 dark:text-neutral-500' : 'text-gray-900 dark:text-neutral-100'">
                    {{ day.meals[mealKey].recipe }}
                  </p>
                  <p class="mt-0.5 text-[11px] text-gray-400">
                    <template v-if="day.meals[mealKey].out">Sin costo</template>
                    <template v-else-if="day.meals[mealKey].leftover">Sin compra · aprovecha lo cocinado</template>
                    <template v-else>{{ day.meals[mealKey].minutes }} min · {{ formatMoney(mealCost(day.meals[mealKey])) }}</template>
                  </p>
                </div>
                <button type="button"
                  class="mt-0.5 inline-flex min-h-[40px] shrink-0 items-center gap-1 rounded-lg border border-gray-200 px-2 text-[10px] font-bold text-gray-500 transition-colors hover:border-primary/40 hover:text-primaryDeep dark:border-neutral-700 dark:text-neutral-400 dark:hover:text-primary"
                  :aria-label="`Cambiar ${mealMeta[mealKey].label.toLowerCase()} del ${day.weekday}`"
                  @click="openPicker(day, mealKey)">
                  <v-icon name="fa-edit" scale="0.55" aria-hidden="true" />
                  Cambiar
                </button>
              </div>
            </div>
          </article>
        </div>
      </div>

      <aside class="space-y-4">
        <section class="card p-4" aria-label="Resumen del menú">
          <p class="text-[10px] font-bold uppercase tracking-wider text-gray-400">Costo del menú</p>
          <div class="mt-1 flex items-baseline justify-between gap-3">
            <p class="text-2xl font-black tabular-nums text-gray-900 dark:text-neutral-100">{{ formatMoney(weeklyCost) }}</p>
            <p class="text-xs font-bold" :class="margin >= 0 ? 'text-primaryDeep dark:text-primary' : 'text-red-600 dark:text-red-400'">
              {{ margin >= 0 ? `${formatMoney(margin)} de margen` : `${formatMoney(Math.abs(margin))} sobre el objetivo` }}
            </p>
          </div>

          <div class="mt-2 h-1.5 overflow-hidden rounded-full bg-gray-200 dark:bg-neutral-700" role="progressbar"
            aria-label="Costo del menú contra el objetivo semanal" aria-valuemin="0" aria-valuemax="100"
            :aria-valuenow="Math.min(100, Math.round(budgetPercent))">
            <div class="h-full rounded-full transition-all" :class="margin >= 0 ? 'bg-primary' : 'bg-red-500'"
              :style="{ width: `${Math.min(100, budgetPercent)}%` }"></div>
          </div>

          <dl class="mt-4 grid grid-cols-2 gap-3 text-xs">
            <div>
              <dt class="text-gray-400">Comidas</dt>
              <dd class="font-bold text-gray-900 dark:text-neutral-100">{{ plannedMealCount }}</dd>
            </div>
            <div>
              <dt class="text-gray-400">Personas</dt>
              <dd class="font-bold text-gray-900 dark:text-neutral-100">{{ people }}</dd>
            </div>
            <div>
              <dt class="text-gray-400">Despensa</dt>
              <dd class="font-bold text-gray-900 dark:text-neutral-100">{{ pantryMealCount }} comidas</dd>
            </div>
            <div>
              <dt class="text-gray-400">Sobras</dt>
              <dd class="font-bold text-gray-900 dark:text-neutral-100">{{ leftoverMealCount }} comidas</dd>
            </div>
          </dl>

          <div class="mt-4 rounded-xl bg-gray-50 p-3 dark:bg-neutral-900/40">
            <p class="text-[10px] font-bold uppercase tracking-wider text-gray-400">Nutrición</p>
            <p class="mt-1 text-xs text-gray-600 dark:text-neutral-300">
              <strong class="text-gray-900 dark:text-neutral-100">{{ balancedMealCount }} de {{ homeMainMealCount }}</strong>
              comidas principales con proteína + verdura.
            </p>
          </div>

          <button type="button" class="btn-primary mt-4 min-h-[44px] w-full justify-center gap-2 text-sm" @click="shoppingOpen = true">
            <v-icon name="hi-shopping-cart" scale="0.8" aria-hidden="true" />
            Generar compra
          </button>
        </section>

        <section class="card bg-primary/5 p-4" aria-label="Explicación de la sugerencia">
          <p class="text-[10px] font-bold uppercase tracking-wider text-primaryDeep dark:text-primary">Por qué esta semana</p>
          <p class="mt-1.5 text-sm leading-relaxed text-gray-700 dark:text-neutral-300">
            Prioricé el pollo y las verduras que vencen pronto. Usé sobras el martes y el jueves para no cocinar de más.
            Queda margen de {{ formatMoney(Math.max(0, margin)) }}.
          </p>
        </section>
      </aside>
    </div>

    <ModalDialog v-if="settingsOpen" title="Configurar menú" size="md" hide-footer @close="settingsOpen = false">
      <template #body>
      <div class="space-y-5">
        <div class="flex items-center justify-between gap-3">
          <div>
            <p class="text-sm font-bold text-gray-900 dark:text-neutral-100">Personas</p>
            <p class="text-xs text-gray-500 dark:text-neutral-400">Para cuántas personas cocinas.</p>
          </div>
          <div class="flex items-center gap-2">
            <button type="button" class="btn-outline h-10 w-10 justify-center p-0" aria-label="Quitar una persona"
              @click="draftPeople = Math.max(1, draftPeople - 1)">−</button>
            <span class="w-6 text-center text-sm font-black tabular-nums">{{ draftPeople }}</span>
            <button type="button" class="btn-outline h-10 w-10 justify-center p-0" aria-label="Agregar una persona"
              @click="draftPeople = Math.min(12, draftPeople + 1)">+</button>
          </div>
        </div>

        <div>
          <p class="text-sm font-bold text-gray-900 dark:text-neutral-100">Comidas</p>
          <div class="mt-2 flex flex-wrap gap-2">
            <button v-for="meal in MEALS" :key="meal.key" type="button"
              class="min-h-[40px] rounded-xl border px-3 text-xs font-bold transition-colors"
              :class="draftMeals.includes(meal.key) ? 'border-primary bg-primary/10 text-primaryDeep dark:text-primary' : 'border-gray-200 text-gray-500 dark:border-neutral-700 dark:text-neutral-400'"
              :aria-pressed="draftMeals.includes(meal.key)" @click="toggleDraftMeal(meal.key)">
              {{ meal.label }}
            </button>
          </div>
        </div>

        <div>
          <p class="text-sm font-bold text-gray-900 dark:text-neutral-100">Días que planificas</p>
          <div class="mt-2 flex flex-wrap gap-2">
            <button v-for="day in days" :key="day.key" type="button"
              class="min-h-[40px] rounded-xl border px-3 text-xs font-bold transition-colors"
              :class="draftDays.includes(day.key) ? 'border-primary bg-primary/10 text-primaryDeep dark:text-primary' : 'border-gray-200 text-gray-500 dark:border-neutral-700 dark:text-neutral-400'"
              :aria-pressed="draftDays.includes(day.key)" @click="toggleDraftDay(day.key)">
              {{ day.weekday.slice(0, 3) }}
            </button>
          </div>
        </div>

        <div>
          <label class="text-sm font-bold text-gray-900 dark:text-neutral-100">
            Tiempo máximo
            <select v-model.number="draftMaxMinutes" class="form-input mt-2 min-h-[44px] w-full rounded-xl text-sm sm:max-w-xs">
              <option :value="20">20 minutos</option>
              <option :value="30">30 minutos</option>
              <option :value="45">45 minutos</option>
              <option :value="60">60 minutos</option>
            </select>
          </label>
        </div>

        <div>
          <p class="text-sm font-bold text-gray-900 dark:text-neutral-100">No incluir</p>
          <p class="text-xs text-gray-500 dark:text-neutral-400">
            Productos o comidas que la IA no debe proponer: alergias, dietas o disgustos.
          </p>
          <div v-if="draftExclusions.length" class="mt-2 flex flex-wrap gap-1.5">
            <span v-for="item in draftExclusions" :key="item"
              class="inline-flex items-center gap-1 rounded-full bg-gray-100 px-2 py-1 text-[10px] font-semibold text-gray-600 dark:bg-neutral-700 dark:text-neutral-300">
              {{ item }}
              <button type="button" class="rounded-full px-1 text-gray-400 hover:text-red-500"
                :aria-label="`Quitar ${item}`" @click="removeDraftExclusion(item)">×</button>
            </span>
          </div>
          <div class="mt-2 flex gap-2">
            <input v-model="newExclusion" type="text" placeholder="Ej. pescado, maní, cerdo"
              class="form-input min-h-[44px] min-w-0 flex-1 rounded-xl text-sm"
              @keyup.enter.prevent="addDraftExclusion" />
            <button type="button" class="btn-outline min-h-[44px] shrink-0 px-3 text-xs" @click="addDraftExclusion">
              Agregar
            </button>
          </div>
        </div>

        <div>
          <div class="flex flex-wrap items-center justify-between gap-2">
            <div>
              <p class="text-sm font-bold text-gray-900 dark:text-neutral-100">Mis comidas</p>
              <p class="text-xs text-gray-500 dark:text-neutral-400">
                {{ customRecipes.length }} {{ customRecipes.length === 1 ? 'propia' : 'propias' }} en el catálogo.
              </p>
            </div>
            <button type="button" class="btn-outline min-h-[40px] px-3 text-xs" @click="openCustomRecipeFromSettings">
              Agregar comida
            </button>
          </div>
          <ul v-if="customRecipes.length" class="mt-2 space-y-1.5">
            <li v-for="recipe in customRecipes" :key="recipe.id"
              class="flex items-center justify-between gap-3 rounded-lg bg-gray-50 px-3 py-2 text-xs dark:bg-neutral-900/40">
              <span class="min-w-0">
                <span class="block truncate font-bold text-gray-800 dark:text-neutral-200">{{ recipe.name }}</span>
                <span class="text-gray-400">{{ recipe.mealTypes.map((key) => mealMeta[key].label).join(' · ') }}</span>
              </span>
              <button type="button" class="shrink-0 font-bold text-red-500 hover:underline"
                @click="removeCustomRecipe(recipe.id)">Eliminar</button>
            </li>
          </ul>
        </div>

        <p class="text-[11px] text-gray-400">
          El prototipo aplica personas, comidas, días y exclusiones al menú de ejemplo. El tiempo se usará en el motor final.
        </p>

        <button type="button" class="btn-primary min-h-[44px] w-full justify-center text-sm" @click="applySettings">
          Aplicar
        </button>
      </div>
      </template>
    </ModalDialog>

    <ModalDialog v-if="picker" :title="pickerTitle" hide-footer @close="picker = null">
      <template #body>
      <div class="space-y-2">
        <p v-if="pickerOptions.length === 0" class="rounded-xl bg-gray-50 p-3 text-xs text-gray-500 dark:bg-neutral-900/40 dark:text-neutral-400">
          No hay opciones disponibles con las exclusiones actuales.
        </p>
        <button v-for="option in pickerOptions" :key="option.recipe" type="button"
          class="flex w-full items-center justify-between gap-3 rounded-xl border border-gray-200 px-4 py-3 text-left transition-colors hover:border-primary/40 hover:bg-primary/5 dark:border-neutral-700 dark:hover:bg-neutral-700/30"
          @click="chooseRecipe(option)">
          <span class="min-w-0">
            <span class="flex items-center gap-1.5">
              <span class="block truncate text-sm font-bold text-gray-900 dark:text-neutral-100">{{ option.recipe }}</span>
              <span v-if="option.custom" class="rounded-full bg-sky-50 px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wide text-sky-700 dark:bg-sky-900/30 dark:text-sky-300">
                Propia
              </span>
            </span>
            <span class="mt-0.5 block text-[11px] text-gray-400">
              <template v-if="option.out">Sin costo</template>
              <template v-else-if="option.leftover">Sin compra</template>
              <template v-else>{{ option.minutes }} min · {{ formatMoney(option.cost) }}</template>
            </span>
          </span>
          <v-icon name="hi-chevron-right" scale="0.7" class="shrink-0 text-gray-300" aria-hidden="true" />
        </button>

        <button type="button"
          class="mt-3 inline-flex min-h-[44px] w-full items-center justify-center gap-1.5 rounded-xl border border-dashed border-gray-300 text-xs font-bold text-gray-500 transition-colors hover:border-primary/40 hover:text-primaryDeep dark:border-neutral-600 dark:text-neutral-400 dark:hover:text-primary"
          @click="openCustomRecipeFromPicker">
          <v-icon name="hi-plus" scale="0.7" aria-hidden="true" />
          Agregar una comida propia
        </button>
      </div>
      </template>
    </ModalDialog>

    <ModalDialog v-if="customRecipeOpen" title="Agregar comida propia" hide-footer @close="closeCustomRecipe">
      <template #body>
        <div class="space-y-4">
          <label class="block text-sm font-bold text-gray-900 dark:text-neutral-100">
            Nombre
            <input v-model="draftRecipe.name" type="text" placeholder="Ej. Tallarín verde con pollo"
              class="form-input mt-2 min-h-[44px] w-full rounded-xl text-sm" />
          </label>

          <label class="block text-sm font-bold text-gray-900 dark:text-neutral-100">
            Ingredientes
            <textarea v-model="draftRecipe.ingredients" rows="3"
              placeholder="Ej. pollo, tallarín, espinaca, queso"
              class="form-input mt-2 w-full rounded-xl text-sm"></textarea>
          </label>

          <div>
            <p class="text-sm font-bold text-gray-900 dark:text-neutral-100">Comidas</p>
            <div class="mt-2 flex flex-wrap gap-2">
              <button v-for="meal in MEALS" :key="meal.key" type="button"
                class="min-h-[40px] rounded-xl border px-3 text-xs font-bold transition-colors"
                :class="draftRecipe.mealTypes.includes(meal.key) ? 'border-primary bg-primary/10 text-primaryDeep dark:text-primary' : 'border-gray-200 text-gray-500 dark:border-neutral-700 dark:text-neutral-400'"
                :aria-pressed="draftRecipe.mealTypes.includes(meal.key)" @click="toggleDraftRecipeMeal(meal.key)">
                {{ meal.label }}
              </button>
            </div>
          </div>

          <div class="grid grid-cols-2 gap-3">
            <label class="text-sm font-bold text-gray-900 dark:text-neutral-100">
              Minutos
              <input v-model.number="draftRecipe.minutes" type="number" min="1" max="180"
                class="form-input mt-2 min-h-[44px] w-full rounded-xl text-sm" />
            </label>
            <label class="text-sm font-bold text-gray-900 dark:text-neutral-100">
              Costo para 2
              <input v-model.number="draftRecipe.cost" type="number" min="0" step="0.5"
                class="form-input mt-2 min-h-[44px] w-full rounded-xl text-sm" />
            </label>
          </div>

          <p v-if="customRecipeError" class="text-xs font-semibold text-red-500">{{ customRecipeError }}</p>
          <p class="text-[11px] text-gray-400">La comida queda en tu catálogo y la IA podrá proponerla.</p>

          <button type="button" class="btn-primary min-h-[44px] w-full justify-center text-sm" @click="addCustomRecipe">
            Guardar comida
          </button>
        </div>
      </template>
    </ModalDialog>

    <ModalDialog v-if="shoppingOpen" title="Compra de la semana" hide-footer @close="shoppingOpen = false">
      <template #body>
      <div class="space-y-4">
        <div class="rounded-xl bg-gray-50 p-3 dark:bg-neutral-900/40">
          <p class="text-xs font-bold uppercase tracking-wider text-gray-400">Semana del 9 al 15 de noviembre</p>
          <p class="mt-1 text-sm text-gray-700 dark:text-neutral-300">
            Objetivo {{ formatMoney(weeklyTarget) }} · Estimado {{ formatMoney(shoppingTotal) }} ·
            <span :class="shoppingTotal <= weeklyTarget ? 'text-primaryDeep dark:text-primary' : 'text-red-600 dark:text-red-400'">
              {{ shoppingTotal <= weeklyTarget ? `${formatMoney(weeklyTarget - shoppingTotal)} de margen` : `${formatMoney(shoppingTotal - weeklyTarget)} sobre el objetivo` }}
            </span>
          </p>
        </div>

        <ul class="divide-y divide-gray-100 dark:divide-neutral-700">
          <li v-for="item in shoppingItems" :key="item.name" class="flex items-center justify-between gap-3 py-2.5 text-sm">
            <span class="min-w-0">
              <span class="font-semibold text-gray-900 dark:text-neutral-100">{{ item.name }}</span>
              <span class="ml-1 text-[11px] text-gray-400">{{ item.quantity }}</span>
            </span>
            <span class="shrink-0 font-bold tabular-nums text-gray-700 dark:text-neutral-300">{{ formatMoney(shoppingItemCost(item.cost)) }}</span>
          </li>
        </ul>

        <p class="text-[11px] text-gray-400">
          Estimado con precios recientes. La compra final puede variar. No incluye restaurantes ni limpieza.
        </p>

        <button type="button" class="btn-outline min-h-[44px] w-full justify-center text-sm" @click="shoppingOpen = false">
          Cerrar
        </button>
      </div>
      </template>
    </ModalDialog>
  </div>
</template>

<script lang="ts" setup>
import { computed, reactive, ref } from 'vue';
import ModalDialog from '@/components/ModalDialog.vue';
import { formatMoney } from '@/utils/shoppingFormat';

type MealKey = 'breakfast' | 'lunch' | 'dinner';

interface MealPlan {
  recipe: string;
  minutes: number;
  cost: number;
  leftover?: boolean;
  out?: boolean;
  cookDouble?: boolean;
  pantry?: boolean;
  nutrition?: boolean;
  ingredients?: string;
  custom?: boolean;
}

interface CustomRecipe {
  id: string;
  name: string;
  ingredients: string;
  mealTypes: MealKey[];
  minutes: number;
  cost: number;
}

interface DayPlan {
  key: string;
  weekday: string;
  dayNumber: number;
  meals: Record<MealKey, MealPlan>;
}

const MEALS: { key: MealKey; label: string; dot: string }[] = [
  { key: 'breakfast', label: 'Desayuno', dot: 'bg-amber-400' },
  { key: 'lunch', label: 'Almuerzo', dot: 'bg-primary' },
  { key: 'dinner', label: 'Cena', dot: 'bg-indigo-400' }
];

const mealMeta = Object.fromEntries(MEALS.map((meal) => [meal.key, meal])) as Record<MealKey, { key: MealKey; label: string; dot: string }>;
const allMealKeys = MEALS.map((meal) => meal.key);

const days = ref<DayPlan[]>([
  {
    key: 'mon', weekday: 'Lunes', dayNumber: 9,
    meals: {
      breakfast: { recipe: 'Avena con plátano y huevo', minutes: 10, cost: 6, pantry: true, nutrition: true },
      lunch: { recipe: 'Arroz con pollo y ensalada', minutes: 35, cost: 36, cookDouble: true, pantry: true, nutrition: true },
      dinner: { recipe: 'Sopa de verduras con pollo', minutes: 20, cost: 9, pantry: true, nutrition: true }
    }
  },
  {
    key: 'tue', weekday: 'Martes', dayNumber: 10,
    meals: {
      breakfast: { recipe: 'Pan con palta y huevo', minutes: 10, cost: 7, nutrition: true },
      lunch: { recipe: 'Sobras de arroz con pollo', minutes: 0, cost: 0, leftover: true, nutrition: true },
      dinner: { recipe: 'Tortilla de espinaca y pan', minutes: 20, cost: 9, nutrition: true }
    }
  },
  {
    key: 'wed', weekday: 'Miércoles', dayNumber: 11,
    meals: {
      breakfast: { recipe: 'Yogur con fruta y avena', minutes: 5, cost: 6, pantry: true, nutrition: true },
      lunch: { recipe: 'Lentejas con arroz y ensalada', minutes: 30, cost: 14, pantry: true, nutrition: true },
      dinner: { recipe: 'Sándwich de pollo y ensalada', minutes: 15, cost: 10, nutrition: true }
    }
  },
  {
    key: 'thu', weekday: 'Jueves', dayNumber: 12,
    meals: {
      breakfast: { recipe: 'Pan con tortilla de verduras', minutes: 15, cost: 7, nutrition: true },
      lunch: { recipe: 'Tallarín saltado de pollo con verduras', minutes: 30, cost: 34, cookDouble: true, nutrition: true },
      dinner: { recipe: 'Sobras de tallarín saltado', minutes: 0, cost: 0, leftover: true, nutrition: true }
    }
  },
  {
    key: 'fri', weekday: 'Viernes', dayNumber: 13,
    meals: {
      breakfast: { recipe: 'Avena con manzana', minutes: 10, cost: 5, pantry: true, nutrition: true },
      lunch: { recipe: 'Pescado al horno con papa y ensalada', minutes: 35, cost: 20, nutrition: true },
      dinner: { recipe: 'Revuelto de huevo con tomate y pan', minutes: 15, cost: 8, nutrition: true }
    }
  },
  {
    key: 'sat', weekday: 'Sábado', dayNumber: 14,
    meals: {
      breakfast: { recipe: 'Pan con huevo y jugo de naranja', minutes: 15, cost: 8, nutrition: true },
      lunch: { recipe: 'Frejoles con arroz, plátano y ensalada', minutes: 30, cost: 13, pantry: true, nutrition: true },
      dinner: { recipe: 'Ensalada de atún y pan', minutes: 15, cost: 11, nutrition: true }
    }
  },
  {
    key: 'sun', weekday: 'Domingo', dayNumber: 15,
    meals: {
      breakfast: { recipe: 'Fruta, pan y queso', minutes: 5, cost: 6, nutrition: true },
      lunch: { recipe: 'Causa de atún con ensalada', minutes: 25, cost: 16, nutrition: true },
      dinner: { recipe: 'Comer fuera', minutes: 0, cost: 0, out: true }
    }
  }
]);

const RECIPE_OPTIONS: Record<MealKey, MealPlan[]> = {
  breakfast: [
    { recipe: 'Avena con plátano y huevo', minutes: 10, cost: 6, pantry: true, nutrition: true },
    { recipe: 'Pan con palta y huevo', minutes: 10, cost: 7, nutrition: true },
    { recipe: 'Yogur con fruta y avena', minutes: 5, cost: 6, pantry: true, nutrition: true },
    { recipe: 'Pan con tortilla de verduras', minutes: 15, cost: 7, nutrition: true }
  ],
  lunch: [
    { recipe: 'Arroz con pollo y ensalada', minutes: 35, cost: 18, pantry: true, nutrition: true },
    { recipe: 'Lentejas con arroz y ensalada', minutes: 30, cost: 14, pantry: true, nutrition: true },
    { recipe: 'Tallarín saltado de pollo con verduras', minutes: 30, cost: 17, nutrition: true },
    { recipe: 'Pescado al horno con papa y ensalada', minutes: 35, cost: 20, nutrition: true },
    { recipe: 'Sobras del día anterior', minutes: 0, cost: 0, leftover: true, nutrition: true },
    { recipe: 'Comer fuera', minutes: 0, cost: 0, out: true }
  ],
  dinner: [
    { recipe: 'Sopa de verduras con pollo', minutes: 20, cost: 9, pantry: true, nutrition: true },
    { recipe: 'Tortilla de espinaca y pan', minutes: 20, cost: 9, nutrition: true },
    { recipe: 'Sándwich de pollo y ensalada', minutes: 15, cost: 10, nutrition: true },
    { recipe: 'Revuelto de huevo con tomate y pan', minutes: 15, cost: 8, nutrition: true },
    { recipe: 'Sobras del día anterior', minutes: 0, cost: 0, leftover: true, nutrition: true },
    { recipe: 'Comer fuera', minutes: 0, cost: 0, out: true }
  ]
};

const monthlyBudget = 1000;
const monthlySpent = 280;
const shoppingDays = 3;
const availableBudget = monthlyBudget - monthlySpent;
const weeklyTarget = availableBudget / shoppingDays;

const people = ref(2);
const activeMeals = ref<MealKey[]>([...allMealKeys]);
const activeDays = ref<string[]>(days.value.map((day) => day.key));

const settingsOpen = ref(false);
const draftPeople = ref(2);
const draftMeals = ref<MealKey[]>([...allMealKeys]);
const draftDays = ref<string[]>(days.value.map((day) => day.key));
const draftMaxMinutes = ref(30);

const excludedItems = ref<string[]>([]);
const draftExclusions = ref<string[]>([]);
const newExclusion = ref('');

const customRecipes = ref<CustomRecipe[]>([]);
const customRecipeOpen = ref(false);
const customRecipeTarget = ref<{ dayKey: string; mealKey: MealKey } | null>(null);
const customRecipeError = ref('');
const draftRecipe = reactive({
  name: '',
  ingredients: '',
  mealTypes: ['lunch'] as MealKey[],
  minutes: 30,
  cost: 15
});

const picker = ref<{ dayKey: string; mealKey: MealKey } | null>(null);
const shoppingOpen = ref(false);
const suggesting = ref(false);
const suggestionMessage = ref('');
const SHOPPING_BASE_TOTAL = 225;

const peopleScale = computed(() => people.value / 2);
const activeMealList = computed(() => allMealKeys.filter((key) => activeMeals.value.includes(key)));
const activeDayList = computed(() => days.value.filter((day) => activeDays.value.includes(day.key)));

const fold = (text: string) => text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const isMealExcluded = (meal: MealPlan) => {
  const haystack = fold(`${meal.recipe} ${meal.ingredients ?? ''}`);
  return excludedItems.value.some((item) => haystack.includes(fold(item)));
};

const customOptionsFor = (mealKey: MealKey): MealPlan[] =>
  customRecipes.value
    .filter((recipe) => recipe.mealTypes.includes(mealKey))
    .map((recipe) => ({
      recipe: recipe.name,
      ingredients: recipe.ingredients,
      minutes: recipe.minutes,
      cost: recipe.cost,
      custom: true,
      nutrition: false
    }));

const replaceExcludedMeals = () => {
  for (const day of days.value) {
    for (const key of allMealKeys) {
      const meal = day.meals[key];
      if (meal.out || meal.leftover || !isMealExcluded(meal)) continue;

      const fallback = [...RECIPE_OPTIONS[key], ...customOptionsFor(key)].find(
        (option) => !isMealExcluded(option) && option.recipe !== meal.recipe && !option.out && !option.leftover
      );

      day.meals[key] = fallback
        ? { ...fallback }
        : { recipe: 'Comida libre', minutes: 0, cost: 0, nutrition: false };
    }
  }
};

const mealCost = (meal: MealPlan) => Math.round(meal.cost * peopleScale.value * 100) / 100;
const dayCost = (day: DayPlan) => activeMealList.value.reduce((sum, key) => sum + mealCost(day.meals[key]), 0);
const weeklyCost = computed(() => activeDayList.value.reduce((sum, day) => sum + dayCost(day), 0));
const margin = computed(() => Math.round((weeklyTarget - weeklyCost.value) * 100) / 100);
const budgetPercent = computed(() => (weeklyTarget > 0 ? (weeklyCost.value / weeklyTarget) * 100 : 0));
const plannedMealCount = computed(() => activeDayList.value.length * activeMealList.value.length);

const homeMainMealCount = computed(() =>
  activeDayList.value.reduce((sum, day) => {
    return sum + (['lunch', 'dinner'] as MealKey[])
      .filter((key) => activeMeals.value.includes(key) && !day.meals[key].out)
      .length;
  }, 0)
);

const balancedMealCount = computed(() =>
  activeDayList.value.reduce((sum, day) => {
    return sum + (['lunch', 'dinner'] as MealKey[])
      .filter((key) => activeMeals.value.includes(key) && day.meals[key].nutrition && !day.meals[key].out)
      .length;
  }, 0)
);

const pantryMealCount = computed(() =>
  activeDayList.value.reduce((sum, day) => {
    return sum + activeMealList.value.filter((key) => day.meals[key].pantry).length;
  }, 0)
);

const leftoverMealCount = computed(() =>
  activeDayList.value.reduce((sum, day) => {
    return sum + activeMealList.value.filter((key) => day.meals[key].leftover).length;
  }, 0)
);

const pickerTitle = computed(() => {
  if (!picker.value) return '';
  return `Cambiar ${mealMeta[picker.value.mealKey].label.toLowerCase()}`;
});

const pickerOptions = computed(() => {
  if (!picker.value) return [];

  return [...RECIPE_OPTIONS[picker.value.mealKey], ...customOptionsFor(picker.value.mealKey)]
    .filter((option) => !isMealExcluded(option))
    .filter((option, index, all) => all.findIndex((candidate) => candidate.recipe === option.recipe) === index);
});

const shoppingItems = [
  { name: 'Pollo', quantity: '2 kg', cost: 30 },
  { name: 'Pescado', quantity: '1 kg', cost: 26 },
  { name: 'Huevos', quantity: '30 unidades', cost: 18 },
  { name: 'Lácteos', quantity: 'yogur y queso', cost: 18 },
  { name: 'Pan', quantity: '2 unidades', cost: 12 },
  { name: 'Arroz', quantity: '1 kg', cost: 6 },
  { name: 'Lentejas', quantity: '500 g', cost: 5 },
  { name: 'Frejoles', quantity: '500 g', cost: 5 },
  { name: 'Verduras', quantity: 'surtidas', cost: 45 },
  { name: 'Frutas', quantity: 'surtidas', cost: 28 },
  { name: 'Despensa', quantity: 'aceite, avena, atún', cost: 32 }
];

const shoppingItemCost = (cost: number) => Math.round(cost * (weeklyCost.value / SHOPPING_BASE_TOTAL) * 100) / 100;
const shoppingTotal = computed(() => shoppingItems.reduce((sum, item) => sum + shoppingItemCost(item.cost), 0));

const openSettings = () => {
  draftPeople.value = people.value;
  draftMeals.value = [...activeMeals.value];
  draftDays.value = [...activeDays.value];
  draftExclusions.value = [...excludedItems.value];
  newExclusion.value = '';
  settingsOpen.value = true;
};

const toggleDraftMeal = (key: MealKey) => {
  draftMeals.value = draftMeals.value.includes(key)
    ? draftMeals.value.filter((meal) => meal !== key)
    : [...draftMeals.value, key];
};

const toggleDraftDay = (key: string) => {
  draftDays.value = draftDays.value.includes(key)
    ? draftDays.value.filter((day) => day !== key)
    : [...draftDays.value, key];
};

const addDraftExclusion = () => {
  const item = newExclusion.value.trim();
  if (!item) return;

  const alreadyThere = draftExclusions.value.some((current) => fold(current) === fold(item));
  if (!alreadyThere) {
    draftExclusions.value = [...draftExclusions.value, item];
  }
  newExclusion.value = '';
};

const removeDraftExclusion = (item: string) => {
  draftExclusions.value = draftExclusions.value.filter((current) => current !== item);
};

const applySettings = () => {
  people.value = draftPeople.value;
  activeMeals.value = [...draftMeals.value];
  activeDays.value = [...draftDays.value];
  excludedItems.value = [...draftExclusions.value];
  replaceExcludedMeals();
  settingsOpen.value = false;
};

const resetDraftRecipe = () => {
  draftRecipe.name = '';
  draftRecipe.ingredients = '';
  draftRecipe.mealTypes = ['lunch'];
  draftRecipe.minutes = 30;
  draftRecipe.cost = 15;
  customRecipeError.value = '';
};

const openCustomRecipe = (target: { dayKey: string; mealKey: MealKey } | null = null) => {
  resetDraftRecipe();
  customRecipeTarget.value = target;
  if (target) {
    draftRecipe.mealTypes = [target.mealKey];
  }
  customRecipeOpen.value = true;
};

const openCustomRecipeFromSettings = () => {
  settingsOpen.value = false;
  window.setTimeout(() => openCustomRecipe(), 120);
};

const openCustomRecipeFromPicker = () => {
  if (!picker.value) return;

  const target = { ...picker.value };
  picker.value = null;
  window.setTimeout(() => openCustomRecipe(target), 120);
};

const toggleDraftRecipeMeal = (key: MealKey) => {
  draftRecipe.mealTypes = draftRecipe.mealTypes.includes(key)
    ? draftRecipe.mealTypes.filter((meal) => meal !== key)
    : [...draftRecipe.mealTypes, key];
};

const closeCustomRecipe = () => {
  customRecipeOpen.value = false;
  customRecipeTarget.value = null;
  customRecipeError.value = '';
};

const addCustomRecipe = () => {
  const name = draftRecipe.name.trim();
  if (!name) {
    customRecipeError.value = 'Ponle un nombre a la comida.';
    return;
  }
  if (draftRecipe.mealTypes.length === 0) {
    customRecipeError.value = 'Elige al menos una comida.';
    return;
  }

  customRecipes.value.push({
    id: `custom-${Date.now()}`,
    name,
    ingredients: draftRecipe.ingredients.trim(),
    mealTypes: [...draftRecipe.mealTypes],
    minutes: Math.max(1, Number(draftRecipe.minutes) || 1),
    cost: Math.max(0, Number(draftRecipe.cost) || 0)
  });

  const target = customRecipeTarget.value;
  customRecipeOpen.value = false;
  customRecipeTarget.value = null;
  customRecipeError.value = '';
  resetDraftRecipe();

  if (target) {
    const day = days.value.find((candidate) => candidate.key === target.dayKey);
    if (day) {
      day.meals[target.mealKey] = {
        recipe: name,
        ingredients: draftRecipe.ingredients.trim(),
        minutes: Math.max(1, Number(draftRecipe.minutes) || 1),
        cost: Math.max(0, Number(draftRecipe.cost) || 0),
        custom: true,
        nutrition: false
      };
    }
    suggestionMessage.value = `Comida agregada a ${mealMeta[target.mealKey].label.toLowerCase()}: ${name}.`;
  } else {
    suggestionMessage.value = `Comida agregada: ${name}. Ya puedes elegirla al cambiar una comida.`;
  }

  window.setTimeout(() => {
    suggestionMessage.value = '';
  }, 3500);
};

const removeCustomRecipe = (id: string) => {
  customRecipes.value = customRecipes.value.filter((recipe) => recipe.id !== id);
};

const openPicker = (day: DayPlan, mealKey: MealKey) => {
  picker.value = { dayKey: day.key, mealKey };
};

const chooseRecipe = (option: MealPlan) => {
  if (!picker.value) return;
  const day = days.value.find((candidate) => candidate.key === picker.value?.dayKey);
  if (day) {
    day.meals[picker.value.mealKey] = { ...option };
  }
  picker.value = null;
};

const suggestWeek = () => {
  if (suggesting.value) return;
  suggesting.value = true;
  suggestionMessage.value = '';
  window.setTimeout(() => {
    suggesting.value = false;
    replaceExcludedMeals();
    suggestionMessage.value = 'Semana regenerada con los mismos criterios: despensa primero, sobras y presupuesto.';
    window.setTimeout(() => {
      suggestionMessage.value = '';
    }, 3500);
  }, 900);
};
</script>
