<template>
  <section>
    <div class="mb-4 flex flex-wrap items-center justify-between gap-3">
      <div class="flex items-center gap-3">
        <span aria-hidden="true"
          class="hidden h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-primary/15 to-emerald-100 text-2xl shadow-sm dark:from-primary/20 dark:to-emerald-900/20 sm:flex">
          🍽️
        </span>
        <div>
          <h2 class="text-lg font-bold text-gray-900 dark:text-neutral-100">Menú semanal</h2>
          <p class="text-sm text-gray-500 dark:text-neutral-400">{{ weekRangeLabel }}</p>
        </div>
      </div>
      <div class="flex flex-wrap items-center gap-1.5">
        <IconButton label="Configurar menú" icon="hi-cog" variant="outline" @click="settingsOpen = true" />
        <IconButton label="Ajustar por chat" icon="hi-chat-alt-2" variant="outline" @click="openChat" />
        <IconButton label="Ver compra" icon="hi-shopping-cart" variant="outline" @click="openShoppingList" />
        <button type="button"
          class="btn-primary inline-flex min-h-[44px] items-center gap-2 rounded-xl px-3 text-sm disabled:opacity-60"
          :disabled="suggesting || visibleDays.length === 0 || weekIsPast" @click="suggestWeek">
          <v-icon name="hi-sparkles" scale="0.8" aria-hidden="true" />
          <span>{{ suggesting ? 'Sugiriendo…' : 'Sugerir semana' }}</span>
        </button>
      </div>
    </div>

    <div class="mb-4 flex flex-wrap items-center gap-2">
      <div class="inline-flex items-center gap-1 rounded-xl border border-gray-200 bg-white p-1 dark:border-neutral-700 dark:bg-neutral-800">
        <IconButton label="Semana anterior" icon="hi-chevron-left" size="sm" @click="changeWeek(-1)" />
        <button type="button"
          class="min-h-[32px] rounded-lg px-2.5 text-xs font-bold text-gray-600 transition-colors hover:bg-gray-50 hover:text-primaryDeep focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 dark:text-neutral-300 dark:hover:bg-neutral-700/40 dark:hover:text-primary"
          @click="goToCurrentWeek">
          Hoy
        </button>
        <IconButton label="Semana siguiente" icon="hi-chevron-right" size="sm" @click="changeWeek(1)" />
      </div>
      <label
        class="inline-flex min-h-[40px] items-center gap-2 rounded-xl border border-gray-200 bg-white px-3 dark:border-neutral-700 dark:bg-neutral-800">
        <v-icon name="hi-calendar" scale="0.75" class="text-gray-400" aria-hidden="true" />
        <span class="sr-only">Elegir semana</span>
        <input type="date" class="bg-transparent text-xs font-semibold text-gray-700 outline-none dark:text-neutral-200"
          :value="weekStart" @change="selectWeek" />
      </label>
    </div>

    <div v-if="suggestionVisible" class="card mb-3 flex flex-wrap items-center justify-between gap-3 bg-primary/5 p-4">
      <p class="text-sm text-gray-700 dark:text-neutral-300">
        Semana lista. La compra ya está calculada con tu despensa y tus precios.
      </p>
      <router-link :to="{ name: 'shopping-menu-list', query: { week_start: weekStart } }"
        class="inline-flex min-h-[36px] items-center rounded-xl bg-primary px-3 text-xs font-bold text-white hover:bg-primaryDeep">
        Ver compra
      </router-link>
    </div>

    <div v-if="menu && adherence.planned > 0" class="card mb-3 flex flex-wrap items-center justify-between gap-3 p-4">
      <div>
        <p class="text-[10px] font-bold uppercase tracking-wider text-gray-400">Adherencia de la semana</p>
        <p class="text-sm font-bold text-gray-900 dark:text-neutral-100">
          {{ adherence.fulfilled }} de {{ adherence.planned }} {{ adherence.planned === 1 ? 'comida' : 'comidas' }} en casa · {{ adherence.percentage }}%
        </p>
      </div>
      <p class="text-xs text-gray-500 dark:text-neutral-400">
        Cociné {{ adherence.cooked }} · Sobras {{ adherence.leftovers }} · Comí fuera {{ adherence.ateOut }} ·
        No cociné {{ adherence.skipped }} · Pendientes {{ adherence.pending }}
      </p>
    </div>

    <div class="mb-4 flex flex-wrap items-center gap-1 rounded-2xl border border-gray-200 bg-white p-1.5 dark:border-neutral-700 dark:bg-neutral-800">
      <IconButton label="Presupuesto de comida" icon="hi-cash" @click="openBudget" />
      <router-link :to="{ name: 'shopping-recipes' }" aria-label="Recetario" title="Recetario"
        class="inline-flex h-11 w-11 items-center justify-center rounded-xl text-gray-500 transition-colors hover:bg-gray-100 hover:text-gray-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 dark:text-neutral-400 dark:hover:bg-neutral-700/40 dark:hover:text-neutral-100">
        <v-icon name="hi-book-open" scale="0.9" aria-hidden="true" />
      </router-link>
      <router-link :to="{ name: 'shopping-plan' }" aria-label="Lista por hábitos" title="Lista por hábitos"
        class="inline-flex h-11 w-11 items-center justify-center rounded-xl text-gray-500 transition-colors hover:bg-gray-100 hover:text-gray-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 dark:text-neutral-400 dark:hover:bg-neutral-700/40 dark:hover:text-neutral-100">
        <v-icon name="hi-clipboard-list" scale="0.9" aria-hidden="true" />
      </router-link>
      <span class="mx-1 h-6 w-px bg-gray-200 dark:bg-neutral-700" aria-hidden="true"></span>
      <IconButton label="Compartir menú" icon="hi-share" @click="shareMenu" />
      <IconButton :label="sharingImage ? 'Generando imagen…' : 'Compartir imagen'" icon="hi-photograph"
        :loading="sharingImage" :disabled="sharingImage" @click="shareMenuImage" />
      <span class="mx-1 h-6 w-px bg-gray-200 dark:bg-neutral-700" aria-hidden="true"></span>
      <IconButton label="Intercambiar días" icon="hi-switch-horizontal" @click="openSwap()" />
      <IconButton label="Mover comida" icon="hi-arrow-right" @click="openSavedMoveMeal()" />
      <span class="mx-1 h-6 w-px bg-gray-200 dark:bg-neutral-700" aria-hidden="true"></span>
      <IconButton label="Vaciar semana" icon="hi-trash" variant="danger" @click="clearWeek" />
    </div>

    <div v-if="loading && !menu" role="status" class="card p-6 text-sm text-gray-500">Cargando menú…</div>
    <div v-else-if="error" role="alert" class="card p-4">
      <p class="text-sm text-red-600 dark:text-red-400">{{ error }}</p>
      <button type="button" class="btn-outline mt-3 min-h-[44px]" @click="load">Reintentar</button>
    </div>
    <div v-else-if="menu" class="space-y-3">
      <div v-if="visibleDays.length === 0" class="card p-6 text-sm text-gray-500">
        No quedan días por planificar en esta semana.
      </div>
      <div v-else class="space-y-3">
        <div class="flex justify-end">
          <div class="inline-flex rounded-xl border border-gray-200 bg-white p-1 dark:border-neutral-700 dark:bg-neutral-800" role="group" aria-label="Vista del menú">
            <button type="button" aria-label="Vista semanal" title="Vista semanal"
              class="inline-flex h-8 w-8 items-center justify-center rounded-lg transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
              :class="viewMode === 'week' ? 'bg-primary text-white' : 'text-gray-500 hover:bg-gray-50 dark:text-neutral-400 dark:hover:bg-neutral-700/30'"
              :aria-pressed="viewMode === 'week'" @click="viewMode = 'week'">
              <v-icon name="hi-view-grid" scale="0.7" aria-hidden="true" />
            </button>
            <button type="button" aria-label="Vista diaria" title="Vista diaria"
              class="inline-flex h-8 w-8 items-center justify-center rounded-lg transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
              :class="viewMode === 'day' ? 'bg-primary text-white' : 'text-gray-500 hover:bg-gray-50 dark:text-neutral-400 dark:hover:bg-neutral-700/30'"
              :aria-pressed="viewMode === 'day'" @click="viewMode = 'day'">
              <v-icon name="hi-view-list" scale="0.7" aria-hidden="true" />
            </button>
          </div>
        </div>

        <div v-if="viewMode === 'week'" class="overflow-x-auto pb-1">
          <div class="grid gap-2" :class="weekGridClass">
            <article v-for="day in visibleDays" :key="day.date" class="card overflow-hidden">
              <header draggable="true" class="cursor-grab border-b border-gray-100 px-3 py-2 active:cursor-grabbing dark:border-neutral-700"
                @dragstart="startSavedDayDrag(day.date, $event)" @dragover.prevent="savedDragOver = `day:${day.date}`"
                @dragleave="savedDragOver = null" @drop.prevent="dropSavedDay(day.date)" @dragend="clearSavedDrag"
                :class="savedDragOver === `day:${day.date}` ? 'bg-primary/5' : ''">
                <p class="text-[10px] font-bold uppercase tracking-wider text-gray-400">{{ day.label.slice(0, 3) }}</p>
                <p class="text-sm font-black text-gray-900 dark:text-neutral-100">{{ day.shortDate }}</p>
              </header>
              <div class="divide-y divide-gray-100 dark:divide-neutral-700">
                <button v-for="meal in activeMealTypes" :key="meal.value" type="button"
                  class="flex w-full cursor-grab items-start gap-2 px-3 py-2.5 text-left transition-colors hover:bg-gray-50 active:cursor-grabbing dark:hover:bg-neutral-700/30"
                  draggable="true" @dragstart="startSavedMealDrag(day.date, meal.value, $event)"
                  @dragover.prevent="savedDragOver = `meal:${day.date}|${meal.value}`" @dragleave="savedDragOver = null"
                  @drop.prevent="dropSavedMeal(day.date, meal.value)" @dragend="clearSavedDrag"
                  :class="savedDragOver === `meal:${day.date}|${meal.value}` ? 'bg-primary/5' : ''"
                  @click="openEntry(day.date, meal.value)">
                  <MealThumb :meal="meal.value" :title="entryFor(day.date, meal.value) ? entryTitle(entryFor(day.date, meal.value)!) : null"
                    :kind="entryFor(day.date, meal.value)?.kind ?? null"
                    :image-url="entryFor(day.date, meal.value)?.recipe?.image_url ?? null" size="sm"
                    :muted="!entryFor(day.date, meal.value)" />
                  <span class="min-w-0 flex-1">
                    <p class="text-[9px] font-bold uppercase tracking-wider text-gray-400">{{ meal.label }}</p>
                    <template v-if="entryFor(day.date, meal.value)">
                      <p class="mt-0.5 truncate text-xs font-semibold text-gray-900 dark:text-neutral-100">
                        {{ entryTitle(entryFor(day.date, meal.value)!) }}
                        <span v-if="entryIsAi(entryFor(day.date, meal.value))" class="font-bold text-violet-600 dark:text-violet-300">
                          ✦ IA
                        </span>
                      </p>
                      <p v-if="entryFor(day.date, meal.value)!.kind !== 'recipe'" class="mt-0.5 truncate text-[10px] text-amber-600 dark:text-amber-300">
                        {{ entryFor(day.date, meal.value)!.kind_label }}
                      </p>
                      <p v-else-if="entryFor(day.date, meal.value)!.status !== 'planned'" class="mt-0.5 truncate text-[10px] text-gray-400">
                        {{ entryFor(day.date, meal.value)!.status_label }}
                      </p>
                      <p v-if="entryDrinkTitle(entryFor(day.date, meal.value)!)" class="mt-0.5 truncate text-[10px] font-semibold text-primaryDeep dark:text-primary">
                        + {{ entryDrinkTitle(entryFor(day.date, meal.value)!) }}
                      </p>
                    </template>
                    <p v-else class="mt-1 text-xs text-gray-400">Agregar</p>
                  </span>
                  <v-icon name="hi-chevron-right" scale="0.6" class="mt-2 shrink-0 text-gray-300 dark:text-neutral-600" aria-hidden="true" />
                </button>
              </div>
            </article>
          </div>
        </div>

        <template v-else>
          <div class="flex gap-1 overflow-x-auto pb-1" role="tablist" aria-label="Días de la semana">
            <button v-for="day in visibleDays" :key="day.date" type="button" role="tab"
              :aria-selected="selectedDate === day.date"
              class="flex min-h-[56px] min-w-[70px] flex-col items-center justify-center rounded-xl border px-2 text-xs transition-colors"
              :class="selectedDate === day.date
                ? 'border-primary bg-primary/10 font-bold text-primaryDeep dark:text-primary'
                : 'border-gray-200 text-gray-500 hover:bg-gray-50 dark:border-neutral-700 dark:text-neutral-400 dark:hover:bg-neutral-700/30'"
              @click="selectedDate = day.date">
              <span class="text-[10px] font-bold uppercase tracking-wider">{{ day.label.slice(0, 3) }}</span>
              <span class="text-base font-black">{{ day.shortDate.split(' ')[0] }}</span>
              <span class="mt-0.5 h-1.5 w-1.5 rounded-full"
                :class="plannedMealsFor(day.date) > 0 ? 'bg-primary' : 'bg-gray-300 dark:bg-neutral-600'"></span>
            </button>
          </div>

          <article v-if="selectedDay" class="card overflow-hidden">
            <header class="flex items-center justify-between gap-3 border-b border-gray-100 px-4 py-3 dark:border-neutral-700">
              <div>
                <p class="text-[10px] font-bold uppercase tracking-wider text-gray-400">
                  {{ selectedDay.label }} {{ selectedDay.shortDate }}
                </p>
                <p class="text-sm font-bold text-gray-900 dark:text-neutral-100">Comidas del día</p>
              </div>
              <div class="flex items-center gap-2">
                <p class="text-xs text-gray-400">
                  {{ plannedMealsFor(selectedDay.date) }} {{ plannedMealsFor(selectedDay.date) === 1 ? 'comida' : 'comidas' }}
                </p>
                <IconButton label="Intercambiar día" icon="hi-switch-horizontal" size="sm"
                  @click="openSwap(selectedDay.date)" />
                <IconButton v-if="plannedMealsFor(selectedDay.date) > 0" label="Vaciar día" icon="hi-trash"
                  variant="danger" size="sm" @click="clearDay(selectedDay.date)" />
              </div>
            </header>
            <div class="divide-y divide-gray-100 dark:divide-neutral-700">
              <button v-for="meal in activeMealTypes" :key="meal.value" type="button"
                class="flex w-full items-start gap-3 px-4 py-3 text-left transition-colors hover:bg-gray-50 dark:hover:bg-neutral-700/30"
                @click="openEntry(selectedDay.date, meal.value)">
                <MealThumb :meal="meal.value" :title="entryFor(selectedDay.date, meal.value) ? entryTitle(entryFor(selectedDay.date, meal.value)!) : null"
                  :kind="entryFor(selectedDay.date, meal.value)?.kind ?? null"
                  :image-url="entryFor(selectedDay.date, meal.value)?.recipe?.image_url ?? null" size="md"
                  :muted="!entryFor(selectedDay.date, meal.value)" />
                <div class="min-w-0 flex-1">
                  <p class="text-[9px] font-bold uppercase tracking-wider text-gray-400">{{ meal.label }}</p>
                  <template v-if="entryFor(selectedDay.date, meal.value)">
                    <div class="mt-0.5 flex flex-wrap items-center gap-1.5">
                      <p class="truncate text-sm font-semibold text-gray-900 dark:text-neutral-100">
                        {{ entryTitle(entryFor(selectedDay.date, meal.value)!) }}
                      </p>
                      <span v-if="entryIsAi(entryFor(selectedDay.date, meal.value))"
                        class="rounded-full bg-violet-100 px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wide text-violet-700 dark:bg-violet-900/30 dark:text-violet-300">
                        ✦ IA
                      </span>
                      <span v-if="entryFor(selectedDay.date, meal.value)!.kind !== 'recipe'"
                        class="rounded-full bg-amber-100 px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wide text-amber-700 dark:bg-amber-900/30 dark:text-amber-300">
                        {{ entryFor(selectedDay.date, meal.value)!.kind_label }}
                      </span>
                      <span v-if="entryFor(selectedDay.date, meal.value)!.status !== 'planned'"
                        class="rounded-full bg-gray-100 px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wide text-gray-500 dark:bg-neutral-700 dark:text-neutral-300">
                        {{ entryFor(selectedDay.date, meal.value)!.status_label }}
                      </span>
                    </div>
                    <p class="mt-0.5 text-[11px] text-gray-400">{{ entryMeta(entryFor(selectedDay.date, meal.value)!) }}</p>
                    <p v-if="entryDrinkTitle(entryFor(selectedDay.date, meal.value)!)" class="mt-0.5 text-[11px] font-semibold text-primaryDeep dark:text-primary">
                      + {{ entryDrinkTitle(entryFor(selectedDay.date, meal.value)!) }}
                    </p>
                  </template>
                  <p v-else class="mt-1 text-sm text-gray-400">Agregar comida</p>
                </div>
                <v-icon name="hi-chevron-right" scale="0.7" class="mt-3 shrink-0 text-gray-300 dark:text-neutral-600" aria-hidden="true" />
              </button>
            </div>
          </article>
        </template>
      </div>
    </div>

    <MenuEntrySheet v-if="entrySheet && menu" :entry="entrySheet.entry" :all-entries="menu.entries"
      :plan-date="entrySheet.date" :meal-type="entrySheet.mealType" :household-size="menu.settings.household_size"
      :recipes="recipes" :saving="savingEntry" :server-errors="entryErrors" @close="entrySheet = null"
      @save="saveEntry" @remove="removeEntry" />

    <MenuSettingsSheet v-if="settingsOpen && menu" :settings="menu.settings" :saving="savingSettings"
      @close="settingsOpen = false" @save="saveSettings" />

    <MenuChatSheet v-if="chatOpen" :messages="chatMessages" :preview="chatPreview" :has-pending="chatHasPending"
      :loading="chatLoading" :sending="chatSending" :applying="chatApplying" :error="chatError"
      @close="chatOpen = false" @send="handleChatSend" @apply="handleChatApply" />

    <MenuPreviewSheet v-if="previewOpen && preview" :preview="preview" :source="previewSource"
      :applying="applyingPreview" :error="previewError" :alternative-loading="previewAlternativeLoading"
      :chat-messages="previewChatMessages" :chat-sending="previewChatSending" :chat-error="previewChatError"
      @cancel="cancelPreview" @apply="applyPreview"
      @remove-entry="removePreviewEntry" @clear-day="clearPreviewDay" @clear-week="clearPreviewWeek"
      @alternative="handlePreviewAlternative" @choose="openRecipePicker"
      @move-request="openPreviewMoveMeal" @move-meal="handlePreviewMoveMeal"
      @move-day-request="openPreviewSwap" @swap-day="handlePreviewSwapDay" @send-chat="handlePreviewChat" />

    <MenuRecipePickerSheet v-if="pickerOpen" :recipes="recipes" :meal="pickerMeal"
      :meal-label="pickerMealLabel" @close="pickerOpen = false" @select="selectPreviewRecipe" />

    <MenuMoveMealSheet v-if="moveMealOpen && menu" :days="allPlanDays" :meals="activeMealTypes"
      :initial-date="moveMealSource" :initial-meal="moveMealType" :saving="movingMeal" :error="moveMealError"
      @close="moveMealOpen = false" @move="handleMoveMeal" />

    <MenuDaySwapSheet v-if="swapOpen && menu" :days="allPlanDays" :initial-date="swapDate"
      :saving="swapping" :error="swapError" @close="swapOpen = false" @swap="handleSwap" />

    <FoodBudgetSheet v-if="budgetOpen" :budget="budget" :categories="budgetCategories"
      :loading="budgetCategoriesLoading" :error="budgetCategoriesError" :saving="savingBudget"
      @close="budgetOpen = false" @retry="loadBudgetCategories" @save="saveBudgetSettings" />
  </section>
</template>

<script lang="ts" setup>
import { computed, onMounted, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import Swal from 'sweetalert2';
import { useToast } from 'vue-toastification';
import { useFoodBudget } from '@/composables/useFoodBudget';
import { useIsMobile } from '@/composables/useMediaQuery';
import { useMenuChat } from '@/composables/useMenuChat';
import { usePreviewChat } from '@/composables/usePreviewChat';
import MealPlanRepository from '@/repositories/MealPlanRepository';
import RecipeRepository from '@/repositories/RecipeRepository';
import { validationErrorsOf } from '@/utils/apiErrors';
import { renderMenuImage } from '@/utils/menuImage';
import { shareOrDownload } from '@/utils/menuImageShare';
import { formatDayMonth, todayInLima } from '@/utils/shoppingFormat';
import { shareOnWhatsApp } from '@/utils/whatsappShare';
import type {
  IFoodBudgetPayload,
  IMealPlan,
  IMealPlanEntry,
  IMealPlanEntryPayload,
  IMealPlanSettingsPayload,
  IRecipe,
  MealType
} from '@/interfaces/IShopping';
import IconButton from '@/components/IconButton.vue';
import FoodBudgetSheet from '@/views/shopping/components/FoodBudgetSheet.vue';
import MenuChatSheet from '@/views/shopping/components/MenuChatSheet.vue';
import MenuDaySwapSheet from '@/views/shopping/components/MenuDaySwapSheet.vue';
import MenuPreviewSheet from '@/views/shopping/components/MenuPreviewSheet.vue';
import MenuMoveMealSheet from '@/views/shopping/components/MenuMoveMealSheet.vue';
import MenuRecipePickerSheet from '@/views/shopping/components/MenuRecipePickerSheet.vue';
import MenuEntrySheet from '@/views/shopping/components/MenuEntrySheet.vue';
import MealThumb from '@/views/shopping/components/MealThumb.vue';
import MenuSettingsSheet from '@/views/shopping/components/MenuSettingsSheet.vue';

const MEALS: { value: MealType; label: string }[] = [
  { value: 'breakfast', label: 'Desayuno' },
  { value: 'lunch', label: 'Almuerzo' },
  { value: 'dinner', label: 'Cena' }
];

const WEEKDAYS = ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado', 'Domingo'];
const MONTHS = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'set', 'oct', 'nov', 'dic'];

const router = useRouter();
const route = useRoute();
const toast = useToast();

const menu = ref<IMealPlan | null>(null);
const recipes = ref<IRecipe[]>([]);
const loading = ref(false);
const error = ref<string | null>(null);
const routeWeekStart = typeof route.query.week_start === 'string' ? route.query.week_start : null;
const weekStart = ref(routeWeekStart ?? mondayOf(parseIso(todayInLima())));
const autoAdvanced = ref(false);
const selectedDate = ref<string | null>(null);
const isMobile = useIsMobile();
const viewMode = ref<'week' | 'day'>(isMobile.value ? 'day' : 'week');
const suggestionVisible = ref(false);

const entrySheet = ref<{ date: string; mealType: MealType; entry: IMealPlanEntry | null } | null>(null);
const settingsOpen = ref(false);
const savingEntry = ref(false);
const savingSettings = ref(false);
const suggesting = ref(false);
const budgetOpen = ref(false);
const chatOpen = ref(false);
const sharingImage = ref(false);
const preview = ref<IMealPlan | null>(null);
const previewSource = ref<'ai' | 'fallback'>('fallback');
const previewOpen = ref(false);
const applyingPreview = ref(false);
const previewError = ref<string | null>(null);
const previewAlternativeLoading = ref<string | null>(null);
const swapOpen = ref(false);
const swapping = ref(false);
const swapError = ref<string | null>(null);
const swapDate = ref('');
const pickerOpen = ref(false);
const pickerDate = ref('');
const pickerMeal = ref<MealType>('lunch');
const moveMealOpen = ref(false);
const moveMealSource = ref('');
const moveMealType = ref<MealType>('lunch');
const movingMeal = ref(false);
const moveMealError = ref<string | null>(null);
const moveMealScope = ref<'preview' | 'saved'>('saved');
const swapScope = ref<'preview' | 'saved'>('saved');
const savedDraggingMeal = ref<{ date: string; meal: MealType } | null>(null);
const savedDraggingDay = ref<string | null>(null);
const savedDragOver = ref<string | null>(null);

const {
  budget,
  categories: budgetCategories,
  categoriesLoading: budgetCategoriesLoading,
  categoriesError: budgetCategoriesError,
  saving: savingBudget,
  loadCategories: loadBudgetCategories,
  save: saveFoodBudget
} = useFoodBudget(async () => {});
const entryErrors = ref<Record<string, string>>({});

const activeMealTypes = computed(() =>
  MEALS.filter((meal) => menu.value?.settings.meal_types.includes(meal.value))
);

const pickerMealLabel = computed(() =>
  MEALS.find((meal) => meal.value === pickerMeal.value)?.label ?? ''
);

const allPlanDays = computed(() => {
  if (!menu.value) return [];

  return Array.from({ length: 7 }, (_, index) => {
    const date = addDays(menu.value!.week.starts_on, index);
    const parsed = parseIso(date);
    const weekday = ((parsed.getDay() + 6) % 7) + 1;

    return {
      date,
      weekday,
      label: WEEKDAYS[index],
      shortDate: `${parsed.getDate()} ${MONTHS[parsed.getMonth()]}`
    };
  }).filter((day) => menu.value!.settings.plan_weekdays.includes(day.weekday));
});

const visibleDays = computed(() => {
  if (!menu.value) return [];

  const days = allPlanDays.value;
  const today = todayInLima();
  const isCurrentWeek = menu.value.week.starts_on <= today && today <= menu.value.week.ends_on;

  return isCurrentWeek ? days.filter((day) => day.date >= today) : days;
});

const selectedDay = computed(() => visibleDays.value.find((day) => day.date === selectedDate.value) ?? visibleDays.value[0] ?? null);

const WEEK_GRID_COLUMNS: Record<number, string> = {
  1: 'grid-cols-1',
  2: 'grid-cols-2',
  3: 'grid-cols-3',
  4: 'grid-cols-4',
  5: 'grid-cols-5',
  6: 'grid-cols-6',
  7: 'grid-cols-7'
};

const weekIsPast = computed(() => menu.value !== null && menu.value.week.ends_on < todayInLima());

const weekGridClass = computed(() => {
  const count = Math.min(7, Math.max(1, visibleDays.value.length));

  return count === 7 ? `${WEEK_GRID_COLUMNS[count]} min-w-[860px]` : WEEK_GRID_COLUMNS[count];
});

const weekRangeLabel = computed(() =>
  menu.value
    ? `Semana del ${formatDayMonth(menu.value.week.starts_on)} al ${formatDayMonth(menu.value.week.ends_on)}`
    : ''
);

const entryFor = (date: string, meal: MealType): IMealPlanEntry | null =>
  menu.value?.entries.find((entry) => entry.plan_date === date && entry.meal_type === meal) ?? null;

const plannedMealsFor = (date: string): number =>
  menu.value?.entries.filter((entry) => entry.plan_date === date).length ?? 0;

const adherence = computed(() => {
  const home = (menu.value?.entries ?? []).filter((entry) => entry.kind === 'recipe' || entry.kind === 'leftover');
  const count = (status: string) => home.filter((entry) => entry.status === status).length;
  const cooked = count('cooked');
  const leftovers = count('leftover');
  const fulfilled = cooked + leftovers;

  return {
    planned: home.length,
    fulfilled,
    percentage: home.length === 0 ? 0 : Math.round((fulfilled * 100) / home.length),
    cooked,
    leftovers,
    ateOut: count('ate_out'),
    skipped: count('skipped'),
    pending: count('planned')
  };
});

const entryTitle = (entry: IMealPlanEntry): string => {
  if (entry.kind === 'eat_out') return 'Comer fuera';
  if (entry.kind === 'free') return 'Comida libre';
  return entry.recipe?.name ?? entry.leftover_from?.recipe_name ?? 'Receta';
};

const entryDrinkTitle = (entry: IMealPlanEntry): string | null => entry.drink_recipe?.name ?? null;

const entryIsAi = (entry: IMealPlanEntry | null): boolean =>
  entry?.kind === 'recipe' && entry.recipe?.origin === 'ai';

const entryMeta = (entry: IMealPlanEntry): string => {
  if (entry.kind === 'eat_out' || entry.kind === 'free') return entry.kind_label;
  if (entry.kind === 'leftover') {
    return `${entry.servings} porc. · de ${entry.leftover_from ? formatDayMonth(entry.leftover_from.plan_date) : 'otra comida'}`;
  }
  const status = entry.status !== 'planned' ? ` · ${entry.status_label}` : '';
  if (entry.cook_servings > entry.servings) {
    return `${entry.servings} porc. · cocina ${entry.cook_servings} · deja sobras${status}`;
  }
  return `${entry.servings} porc.${status}`;
};

const load = async () => {
  loading.value = true;
  error.value = null;

  try {
    const [menuResponse, recipesResponse] = await Promise.all([
      MealPlanRepository.show(weekStart.value),
      RecipeRepository.index()
    ]);
    menu.value = menuResponse.data.data;
    recipes.value = recipesResponse.data.data;
    weekStart.value = menu.value.week.starts_on;
    void router.replace({ query: { ...route.query, week_start: weekStart.value } });

    const today = todayInLima();
    const isCurrentWeek = menu.value.week.starts_on <= today && today <= menu.value.week.ends_on;
    const weekday = ((parseIso(today).getDay() + 6) % 7) + 1;
    const isWeekend = weekday >= 6;

    // En fin de semana se planifica la semana que empieza, no la que termina.
    // Si la semana en curso ya no tiene días por planificar, también se avanza.
    // El usuario puede volver a la actual con "Esta semana" o elegir otra fecha.
    if (!routeWeekStart && !autoAdvanced.value && isCurrentWeek && (isWeekend || visibleDays.value.length === 0)) {
      autoAdvanced.value = true;
      weekStart.value = addDays(menu.value.week.starts_on, 7);
      await load();
      return;
    }

    selectedDate.value = visibleDays.value.find((day) => day.date === today)?.date ?? visibleDays.value[0]?.date ?? null;
  } catch {
    error.value = 'No pudimos cargar el menú.';
  } finally {
    loading.value = false;
  }
};

const {
  messages: previewChatMessages,
  sending: previewChatSending,
  error: previewChatError,
  send: sendPreviewChat,
  reset: resetPreviewChat
} = usePreviewChat();

const {
  messages: chatMessages,
  preview: chatPreview,
  hasPending: chatHasPending,
  loading: chatLoading,
  sending: chatSending,
  applying: chatApplying,
  error: chatError,
  load: loadChat,
  send: sendChat,
  apply: applyChat
} = useMenuChat(async () => {
  await load();
});

const openChat = async () => {
  chatOpen.value = true;
  await loadChat(weekStart.value);
};

const handleChatSend = (text: string) => sendChat(weekStart.value, text);

const handleChatApply = () => applyChat(weekStart.value);

const selectWeek = async (event: Event) => {
  const value = (event.target as HTMLInputElement).value;

  if (value === '') {
    return;
  }

  autoAdvanced.value = true;
  chatOpen.value = false;
  swapOpen.value = false;
  suggestionVisible.value = false;
  weekStart.value = mondayOf(parseIso(value));
  await load();
};

const changeWeek = async (delta: number) => {
  autoAdvanced.value = true;
  chatOpen.value = false;
  swapOpen.value = false;
  suggestionVisible.value = false;
  weekStart.value = addDays(weekStart.value, delta * 7);
  await load();
};

const goToCurrentWeek = async () => {
  autoAdvanced.value = true;
  chatOpen.value = false;
  swapOpen.value = false;
  suggestionVisible.value = false;
  weekStart.value = mondayOf(parseIso(todayInLima()));
  await load();
};

const openEntry = (date: string, mealType: MealType) => {
  entryErrors.value = {};
  entrySheet.value = { date, mealType, entry: entryFor(date, mealType) };
};

const saveEntry = async (payload: IMealPlanEntryPayload) => {
  if (savingEntry.value) return;

  savingEntry.value = true;
  entryErrors.value = {};

  try {
    await MealPlanRepository.saveEntry(payload);
    toast.success('Menú actualizado');
    entrySheet.value = null;
    await load();
  } catch (e) {
    const fields = validationErrorsOf(e);
    entryErrors.value = fields;
    if (Object.keys(fields).length === 0) {
      toast.error('No pudimos guardar la comida');
    }
  } finally {
    savingEntry.value = false;
  }
};

const removeEntry = async () => {
  const entry = entrySheet.value?.entry;
  if (!entry || savingEntry.value) return;

  savingEntry.value = true;

  try {
    await MealPlanRepository.removeEntry(entry.id);
    toast.success('Comida quitada del menú');
    entrySheet.value = null;
    await load();
  } catch {
    toast.error('No pudimos quitar la comida');
  } finally {
    savingEntry.value = false;
  }
};

const saveSettings = async (payload: IMealPlanSettingsPayload) => {
  if (savingSettings.value) return;

  savingSettings.value = true;

  try {
    await MealPlanRepository.updateSettings(payload);
    toast.success('Configuración del menú guardada');
    settingsOpen.value = false;
    await load();
  } catch {
    toast.error('No pudimos guardar la configuración');
  } finally {
    savingSettings.value = false;
  }
};

const suggestWeek = async () => {
  if (suggesting.value) return;

  if (weekIsPast.value) {
    toast.warning('Esa semana ya pasó.');
    return;
  }

  if (visibleDays.value.length === 0) {
    toast.warning('No quedan días por planificar en esta semana.');
    return;
  }

  suggesting.value = true;
  suggestionVisible.value = false;
  previewError.value = null;

  try {
    const response = await MealPlanRepository.previewSuggestion(weekStart.value);
    preview.value = response.data.data;
    previewSource.value = response.data.source;
    previewOpen.value = true;
    previewAlternativeLoading.value = null;
    resetPreviewChat();

    if (response.data.source === 'fallback') {
      toast.warning('La IA no respondió; la propuesta usa tu recetario.');
    }
  } catch {
    toast.error('No pudimos sugerir la semana');
  } finally {
    suggesting.value = false;
  }
};

const openRecipePicker = (date: string, meal: MealType) => {
  if (!preview.value) return;

  pickerDate.value = date;
  pickerMeal.value = meal;
  pickerOpen.value = true;
};

const selectPreviewRecipe = (recipe: IRecipe) => {
  if (!preview.value) return;

  const date = pickerDate.value;
  const meal = pickerMeal.value;
  const current = preview.value.entries.find((entry) => entry.plan_date === date && entry.meal_type === meal);
  const oldId = current?.id ?? null;
  const servings = preview.value.settings.household_size;
  const keepDrink = current?.drink_recipe_id != null
    && current.drink_recipe != null
    && current.drink_recipe.meal_types.includes(meal)
    && current.drink_recipe.course === 'drink';
  const mealLabel = MEALS.find((option) => option.value === meal)?.label ?? '';

  const nutrition = recipe.nutrition === undefined
    ? undefined
    : {
      calories_kcal: Math.round(recipe.nutrition.calories_kcal * servings),
      protein_g: Math.round(recipe.nutrition.protein_g * servings * 10) / 10,
      carbs_g: Math.round(recipe.nutrition.carbs_g * servings * 10) / 10,
      fat_g: Math.round(recipe.nutrition.fat_g * servings * 10) / 10,
      is_complete: recipe.nutrition.is_complete,
      missing: recipe.nutrition.missing
    };

  preview.value.entries = preview.value.entries.filter((entry) => {
    if (entry.plan_date === date && entry.meal_type === meal) return false;
    if (oldId !== null && entry.leftover_of_entry_id === oldId) return false;
    return true;
  });
  preview.value.entries = [
    ...preview.value.entries,
    {
      id: oldId ?? -1 * (preview.value.entries.length + 1),
      plan_date: date,
      meal_type: meal,
      meal_type_label: mealLabel,
      kind: 'recipe',
      kind_label: 'Receta',
      status: 'planned',
      status_label: 'Pendiente',
      recipe_id: recipe.id,
      recipe,
      drink_recipe_id: keepDrink ? current?.drink_recipe_id ?? null : null,
      drink_recipe: keepDrink ? current?.drink_recipe ?? null : null,
      servings,
      cook_servings: servings,
      leftover_of_entry_id: null,
      leftover_from: null,
      nutrition,
      notes: null
    }
  ];
  pickerOpen.value = false;
  toast.success('Plato elegido');
};

const cancelPreview = () => {
  previewOpen.value = false;
  pickerOpen.value = false;
  preview.value = null;
  previewError.value = null;
  previewAlternativeLoading.value = null;
  resetPreviewChat();
};

const handlePreviewAlternative = async (date: string, meal: MealType) => {
  if (!preview.value || previewAlternativeLoading.value !== null) return;

  const key = `${date}|${meal}`;
  previewAlternativeLoading.value = key;

  try {
    const { data } = await MealPlanRepository.suggestAlternative(
      weekStart.value,
      date,
      meal,
      preview.value.entries
    );
    const replacement = data.data;
    const old = preview.value.entries.find((entry) => entry.plan_date === date && entry.meal_type === meal);
    const oldId = old?.id ?? null;

    preview.value.entries = preview.value.entries.filter((entry) => {
      if (entry.plan_date === date && entry.meal_type === meal) return false;
      if (oldId !== null && entry.leftover_of_entry_id === oldId) return false;
      return true;
    });
    preview.value.entries = [...preview.value.entries, replacement];
    toast.success('Otra opción lista');
  } catch {
    toast.error('No pudimos proponer otra opción para esa comida');
  } finally {
    previewAlternativeLoading.value = null;
  }
};

const handlePreviewChat = async (text: string) => {
  if (!preview.value) return;

  const updated = await sendPreviewChat(weekStart.value, text, preview.value.entries);

  if (updated) {
    preview.value.entries = updated;
  }
};

const removePreviewEntry = (id: number) => {
  if (!preview.value) return;

  const removed = new Set<number>([id]);
  preview.value.entries = preview.value.entries.filter((entry) => {
    if (removed.has(entry.id)) return false;
    if (entry.leftover_of_entry_id !== null && removed.has(entry.leftover_of_entry_id)) {
      removed.add(entry.id);
      return false;
    }
    return true;
  });
};

const clearPreviewDay = (date: string) => {
  if (!preview.value) return;

  const removed = new Set(
    preview.value.entries.filter((entry) => entry.plan_date === date).map((entry) => entry.id)
  );
  preview.value.entries = preview.value.entries.filter((entry) => {
    if (removed.has(entry.id)) return false;
    if (entry.leftover_of_entry_id !== null && removed.has(entry.leftover_of_entry_id)) {
      removed.add(entry.id);
      return false;
    }
    return true;
  });
};

const clearPreviewWeek = () => {
  if (!preview.value) return;
  preview.value.entries = [];
};

const applyPreview = async () => {
  if (!preview.value || applyingPreview.value) return;

  applyingPreview.value = true;
  previewError.value = null;

  try {
    await MealPlanRepository.applySuggestion(weekStart.value, preview.value.entries);
    previewOpen.value = false;
    pickerOpen.value = false;
    preview.value = null;
    previewAlternativeLoading.value = null;
    resetPreviewChat();
    suggestionVisible.value = true;
    toast.success('Menú actualizado');
    await load();
  } catch {
    previewError.value = 'No pudimos aplicar la propuesta. Revisa las recetas o vuelve a sugerir.';
  } finally {
    applyingPreview.value = false;
  }
};

const openSwap = (date?: string) => {
  if (allPlanDays.value.length < 2) {
    toast.warning('Esta semana no tiene dos días activos para intercambiar.');
    return;
  }

  swapDate.value = date
    ?? selectedDate.value
    ?? visibleDays.value[0]?.date
    ?? allPlanDays.value[0]?.date
    ?? '';
  swapScope.value = 'saved';
  swapError.value = null;
  swapOpen.value = true;
};

const openPreviewSwap = (date?: string) => {
  if (!preview.value) return;

  swapDate.value = date
    ?? selectedDate.value
    ?? visibleDays.value[0]?.date
    ?? allPlanDays.value[0]?.date
    ?? '';
  swapScope.value = 'preview';
  swapError.value = null;
  swapOpen.value = true;
};

const swapPreviewDays = (dateA: string, dateB: string): boolean => {
  if (!preview.value || dateA === dateB) return false;

  const affected = preview.value.entries.filter((entry) => entry.plan_date === dateA || entry.plan_date === dateB);
  const ids = new Set(affected.map((entry) => entry.id));

  if (affected.some((entry) => entry.kind === 'leftover' || entry.status !== 'planned')) {
    return false;
  }

  if (preview.value.entries.some((entry) => entry.kind === 'leftover'
    && (ids.has(entry.id) || (entry.leftover_of_entry_id !== null && ids.has(entry.leftover_of_entry_id))))) {
    return false;
  }

  preview.value.entries = preview.value.entries.map((entry) => {
    if (entry.plan_date === dateA) return { ...entry, plan_date: dateB };
    if (entry.plan_date === dateB) return { ...entry, plan_date: dateA };
    return entry;
  });

  return true;
};

const movePreviewMeal = (sourceDate: string, targetDate: string, meal: MealType): boolean => {
  if (!preview.value || sourceDate === targetDate) return false;

  const source = preview.value.entries.find((entry) => entry.plan_date === sourceDate && entry.meal_type === meal);
  const target = preview.value.entries.find((entry) => entry.plan_date === targetDate && entry.meal_type === meal);

  if (source === undefined || source.kind === 'leftover' || source.status !== 'planned') {
    return false;
  }

  if (target !== undefined && (target.kind === 'leftover' || target.status !== 'planned')) {
    return false;
  }

  const ids = new Set([source.id, ...(target === undefined ? [] : [target.id])]);

  if (preview.value.entries.some((entry) => entry.kind === 'leftover'
    && (ids.has(entry.id) || (entry.leftover_of_entry_id !== null && ids.has(entry.leftover_of_entry_id))))) {
    return false;
  }

  preview.value.entries = preview.value.entries.map((entry) => {
    if (entry.id === source.id) return { ...entry, plan_date: targetDate };
    if (target !== undefined && entry.id === target.id) return { ...entry, plan_date: sourceDate };
    return entry;
  });

  return true;
};

const handlePreviewSwapDay = (dateA: string, dateB: string) => {
  if (swapPreviewDays(dateA, dateB)) {
    toast.success('Días intercambiados');
  } else {
    toast.error('No puedes intercambiar días con comidas marcadas o sobras.');
  }
};

const handlePreviewMoveMeal = (sourceDate: string, targetDate: string, meal: MealType) => {
  if (movePreviewMeal(sourceDate, targetDate, meal)) {
    toast.success('Comida movida');
  } else {
    toast.error('No puedes mover esa comida: revisa estados o sobras.');
  }
};

const handleSwap = async (dateA: string, dateB: string) => {
  if (swapping.value) return;

  if (swapScope.value === 'preview' && preview.value) {
    if (swapPreviewDays(dateA, dateB)) {
      swapOpen.value = false;
      toast.success('Días intercambiados');
    } else {
      swapError.value = 'No puedes intercambiar días con comidas marcadas o sobras.';
    }
    return;
  }

  swapping.value = true;
  swapError.value = null;

  try {
    await MealPlanRepository.swapDays(weekStart.value, dateA, dateB);
    swapOpen.value = false;
    toast.success('Días intercambiados');
    await load();
  } catch (e) {
    const fields = validationErrorsOf(e);
    swapError.value = Object.values(fields)[0] ?? 'No pudimos intercambiar los días.';
  } finally {
    swapping.value = false;
  }
};

const openPreviewMoveMeal = (date: string, meal: MealType) => {
  moveMealScope.value = 'preview';
  moveMealSource.value = date;
  moveMealType.value = meal;
  moveMealError.value = null;
  moveMealOpen.value = true;
};

const openSavedMoveMeal = () => {
  const date = selectedDate.value
    ?? visibleDays.value[0]?.date
    ?? allPlanDays.value[0]?.date
    ?? '';

  if (date === '') return;

  moveMealScope.value = 'saved';
  moveMealSource.value = date;
  moveMealType.value = activeMealTypes.value[0]?.value ?? 'lunch';
  moveMealError.value = null;
  moveMealOpen.value = true;
};

const handleMoveMeal = async (fromDate: string, toDate: string, meal: MealType) => {
  if (movingMeal.value) return;

  if (moveMealScope.value === 'preview' && preview.value) {
    if (movePreviewMeal(fromDate, toDate, meal)) {
      moveMealOpen.value = false;
      toast.success('Comida movida');
    } else {
      moveMealError.value = 'No puedes mover esa comida: revisa estados o sobras.';
    }
    return;
  }

  movingMeal.value = true;
  moveMealError.value = null;

  try {
    await MealPlanRepository.swapEntries(weekStart.value, fromDate, toDate, meal);
    moveMealOpen.value = false;
    toast.success('Comida movida');
    await load();
  } catch (e) {
    const fields = validationErrorsOf(e);
    moveMealError.value = Object.values(fields)[0] ?? 'No pudimos mover la comida.';
  } finally {
    movingMeal.value = false;
  }
};

const startSavedMealDrag = (date: string, meal: MealType, event: DragEvent) => {
  event.stopPropagation();
  savedDraggingMeal.value = { date, meal };
  savedDraggingDay.value = null;
  event.dataTransfer?.setData('text/plain', `${date}|${meal}`);
  if (event.dataTransfer) event.dataTransfer.effectAllowed = 'move';
};

const dropSavedMeal = async (targetDate: string, meal: MealType) => {
  const source = savedDraggingMeal.value;
  clearSavedDrag();

  if (source === null || source.meal !== meal || source.date === targetDate) return;

  movingMeal.value = true;

  try {
    await MealPlanRepository.swapEntries(weekStart.value, source.date, targetDate, meal);
    toast.success('Comida movida');
    await load();
  } catch (e) {
    const fields = validationErrorsOf(e);
    toast.error(Object.values(fields)[0] ?? 'No pudimos mover la comida.');
  } finally {
    movingMeal.value = false;
  }
};

const startSavedDayDrag = (date: string, event: DragEvent) => {
  event.stopPropagation();
  savedDraggingDay.value = date;
  savedDraggingMeal.value = null;
  event.dataTransfer?.setData('text/plain', date);
  if (event.dataTransfer) event.dataTransfer.effectAllowed = 'move';
};

const dropSavedDay = async (targetDate: string) => {
  const source = savedDraggingDay.value;
  clearSavedDrag();

  if (source === null || source === targetDate) return;

  swapping.value = true;

  try {
    await MealPlanRepository.swapDays(weekStart.value, source, targetDate);
    toast.success('Días intercambiados');
    await load();
  } catch (e) {
    const fields = validationErrorsOf(e);
    toast.error(Object.values(fields)[0] ?? 'No pudimos intercambiar los días.');
  } finally {
    swapping.value = false;
  }
};

const clearSavedDrag = () => {
  savedDraggingMeal.value = null;
  savedDraggingDay.value = null;
  savedDragOver.value = null;
};

const clearWeek = async () => {
  const result = await Swal.fire({
    title: '¿Vaciar la semana?',
    text: 'Se quitan todas las comidas planificadas.',
    icon: 'warning',
    showCancelButton: true,
    confirmButtonText: 'Vaciar',
    cancelButtonText: 'Cancelar'
  });

  if (!result.isConfirmed) return;

  try {
    await MealPlanRepository.clearWeek(weekStart.value);
    toast.success('Semana vaciada');
    await load();
  } catch {
    toast.error('No pudimos vaciar la semana');
  }
};

const clearDay = async (date: string) => {
  const result = await Swal.fire({
    title: '¿Vaciar el día?',
    text: 'Se quitan las comidas planificadas de ese día.',
    icon: 'warning',
    showCancelButton: true,
    confirmButtonText: 'Vaciar',
    cancelButtonText: 'Cancelar'
  });

  if (!result.isConfirmed) return;

  try {
    await MealPlanRepository.clearDay(date);
    toast.success('Día vaciado');
    await load();
  } catch {
    toast.error('No pudimos vaciar el día');
  }
};

const openBudget = () => {
  budgetOpen.value = true;
  loadBudgetCategories();
};

const saveBudgetSettings = async (payload: IFoodBudgetPayload) => {
  if (await saveFoodBudget(payload)) {
    budgetOpen.value = false;
  }
};

const shareMenu = () => {
  if (!menu.value) return;

  const lines = [ `Menú semanal · ${weekRangeLabel.value}` ];

  for (const day of visibleDays.value) {
    lines.push('', `${day.label} ${day.shortDate}`);
    for (const meal of activeMealTypes.value) {
      const entry = entryFor(day.date, meal.value);
      const drink = entry ? entryDrinkTitle(entry) : null;
      lines.push(`${meal.label}: ${entry ? entryTitle(entry) : 'Libre'}${drink ? ` + ${drink}` : ''}`);
    }
  }

  shareOnWhatsApp(lines.join('\n'));
};

const shareMenuImage = async () => {
  if (!menu.value || sharingImage.value) return;

  sharingImage.value = true;

  try {
    const blob = await renderMenuImage({
      title: 'Menú semanal',
      subtitle: weekRangeLabel.value,
      days: visibleDays.value.map((day) => ({
        label: day.label,
        date: day.shortDate,
        meals: activeMealTypes.value.map((meal) => {
          const entry = entryFor(day.date, meal.value);
          const drink = entry ? entryDrinkTitle(entry) : null;
          return { label: meal.label, text: `${entry ? entryTitle(entry) : 'Libre'}${drink ? ` + ${drink}` : ''}` };
        })
      })),
      footer: 'Wajaycha · menú semanal'
    });

    const outcome = await shareOrDownload(blob, `menu-semanal-${weekStart.value}.png`);

    if (outcome === 'downloaded') {
      toast.success('Imagen del menú descargada');
    }
  } catch {
    toast.error('No pudimos generar la imagen del menú');
  } finally {
    sharingImage.value = false;
  }
};

const openShoppingList = () => {
  router.push({ name: 'shopping-menu-list', query: { week_start: weekStart.value } });
};

function parseIso(value: string): Date {
  const [year, month, day] = value.slice(0, 10).split('-').map(Number);
  return new Date(year, month - 1, day);
}

function isoDate(date: Date): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}

function addDays(value: string, days: number): string {
  const date = parseIso(value);
  date.setDate(date.getDate() + days);
  return isoDate(date);
}

function mondayOf(date: Date): string {
  const copy = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  const offset = (copy.getDay() + 6) % 7;
  copy.setDate(copy.getDate() - offset);
  return isoDate(copy);
}

onMounted(async () => {
  await load();
  if (route.query.budget === '1') {
    openBudget();
  }
});
</script>
