<template>
  <section>
    <MenuToolbar :week-range-label="weekRangeLabel" :week-start="weekStart" :suggesting="suggesting"
      :visible-days-count="visibleDays.length" :week-is-past="weekIsPast" :actions-open="actionsOpen"
      @shopping="openShoppingList" @share="shareMenu" @suggest="suggestWeek" @more="actionsOpen = true"
      @previous="changeWeek(-1)" @today="goToCurrentWeek" @next="changeWeek(1)" @select-week="selectWeek" />

    <div v-if="suggestionVisible" class="card mb-3 flex flex-wrap items-center justify-between gap-3 bg-action/5 p-4">
      <p class="text-sm text-ink-soft">
        Semana lista. La compra ya está calculada con tu despensa y tus precios.
      </p>
      <router-link :to="{ name: 'shopping-compra', query: { week_start: weekStart, sources: 'menu' } }"
        class="inline-flex min-h-9 items-center rounded-xl bg-action px-3 text-xs font-bold text-white hover:bg-action-strong">
        Ver compra
      </router-link>
    </div>

    <div v-if="menu && adherence.planned > 0" class="card mb-3 flex flex-wrap items-center justify-between gap-3 p-4">
      <div>
        <p class="text-2xs font-bold uppercase tracking-wider text-ink-faint">Adherencia de la semana</p>
        <p class="text-sm font-bold text-ink">
          {{ adherence.fulfilled }} de {{ adherence.planned }} {{ adherence.planned === 1 ? 'comida' : 'comidas' }} en casa · {{ adherence.percentage }}%
        </p>
      </div>
      <p class="text-xs text-ink-muted">
        Cociné {{ adherence.cooked }} · Sobras {{ adherence.leftovers }} · Comí fuera {{ adherence.ateOut }} ·
        No cociné {{ adherence.skipped }} · Pendientes {{ adherence.pending }}
      </p>
    </div>

    <div v-if="loading && !menu" role="status" class="card p-6 text-sm text-ink-muted">Cargando menú…</div>
    <div v-else-if="error" role="alert" class="card p-4">
      <p class="text-sm text-danger">{{ error }}</p>
      <Button variant="outline" type="button" class="mt-3 min-h-11" @click="load">Reintentar</Button>
    </div>
    <div v-else-if="menu" class="space-y-3">
      <MenuPendingList v-if="pendingMeals.length > 0" :entries="pendingMeals" :reprogramming-id="reprogramming"
        class="mb-3" @reprogram="reprogram" />
      <div v-if="visibleDays.length === 0" class="card p-6 text-sm text-ink-muted">
        No quedan días por planificar en esta semana.
      </div>
      <div v-else class="space-y-3">
        <div class="flex justify-end">
          <div class="inline-flex rounded-xl border border-line bg-surface p-1 border-line bg-surface" role="group" aria-label="Vista del menú">
            <button type="button" aria-label="Vista semanal" title="Vista semanal"
              class="inline-flex h-8 w-8 items-center justify-center rounded-lg transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-action/40"
              :class="viewMode === 'week' ? 'bg-action text-white' : 'text-ink-muted hover:bg-surface-raised text-ink-muted hover:bg-surface-hover'"
              :aria-pressed="viewMode === 'week'" @click="viewMode = 'week'">
              <v-icon name="hi-view-grid" scale="0.7" aria-hidden="true" />
            </button>
            <button type="button" aria-label="Vista diaria" title="Vista diaria"
              class="inline-flex h-8 w-8 items-center justify-center rounded-lg transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-action/40"
              :class="viewMode === 'day' ? 'bg-action text-white' : 'text-ink-muted hover:bg-surface-raised text-ink-muted hover:bg-surface-hover'"
              :aria-pressed="viewMode === 'day'" @click="viewMode = 'day'">
              <v-icon name="hi-view-list" scale="0.7" aria-hidden="true" />
            </button>
          </div>
        </div>

        <div v-if="viewMode === 'week'" class="overflow-x-auto pb-1">
          <div class="grid gap-2" :class="weekGridClass">
            <article v-for="day in visibleDays" :key="day.date" class="card overflow-hidden">
              <header draggable="true" class="cursor-grab border-b border-line-soft px-3 py-2 active:cursor-grabbing border-line"
                @dragstart="startSavedDayDrag(day.date, $event)" @dragover.prevent="savedDragOver = `day:${day.date}`"
                @dragleave="savedDragOver = null" @drop.prevent="dropSavedDay(day.date)" @dragend="clearSavedDrag"
                :class="savedDragOver === `day:${day.date}` ? 'bg-action/5' : ''">
                <p class="text-2xs font-bold uppercase tracking-wider text-ink-faint">{{ day.label.slice(0, 3) }}</p>
                <p class="text-sm font-black text-ink">{{ day.shortDate }}</p>
              </header>
              <div class="divide-y divide-line-soft">
                <button v-for="meal in activeMealTypes" :key="meal.value" type="button"
                  class="flex w-full cursor-grab items-start gap-2 px-3 py-2.5 text-left transition-colors hover:bg-surface-raised active:cursor-grabbing hover:bg-surface-hover"
                  draggable="true" @dragstart="startSavedMealDrag(day.date, meal.value, $event)"
                  @dragover.prevent="savedDragOver = `meal:${day.date}|${meal.value}`" @dragleave="savedDragOver = null"
                  @drop.prevent="dropSavedMeal(day.date, meal.value)" @dragend="clearSavedDrag"
                  :class="savedDragOver === `meal:${day.date}|${meal.value}` ? 'bg-action/5' : ''"
                  @click="openEntry(day.date, meal.value)">
                  <MealThumb :meal="meal.value" :title="entryFor(day.date, meal.value) ? entryTitle(entryFor(day.date, meal.value)!) : null"
                    :kind="entryFor(day.date, meal.value)?.kind ?? null"
                    :image-url="entryFor(day.date, meal.value)?.recipe?.image_url ?? null" size="sm"
                    :muted="!entryFor(day.date, meal.value)" />
                  <span class="min-w-0 flex-1">
                    <p class="text-2xs font-bold uppercase tracking-wider text-ink-faint">{{ meal.label }}</p>
                    <template v-if="entryFor(day.date, meal.value)">
                      <p class="mt-0.5 truncate text-xs font-semibold text-ink">
                        {{ entryTitle(entryFor(day.date, meal.value)!) }}
                        <span v-if="entryIsAi(entryFor(day.date, meal.value))" class="font-bold text-ai text-ai">
                          ✦ IA
                        </span>
                      </p>
                      <p v-if="entryFor(day.date, meal.value)!.kind !== 'recipe'" class="mt-0.5 truncate text-2xs text-warning text-warning">
                        {{ entryFor(day.date, meal.value)!.kind_label }}
                      </p>
                      <p v-else-if="entryFor(day.date, meal.value)!.status !== 'planned'" class="mt-0.5 truncate text-2xs text-ink-faint">
                        {{ entryFor(day.date, meal.value)!.status_label }}
                      </p>
                      <p v-if="entryDrinkTitle(entryFor(day.date, meal.value)!)" class="mt-0.5 truncate text-2xs font-semibold text-action-strong ">
                        + {{ entryDrinkTitle(entryFor(day.date, meal.value)!) }}
                      </p>
                    </template>
                    <p v-else class="mt-1 text-xs text-ink-faint">Agregar</p>
                  </span>
                  <v-icon name="hi-chevron-right" scale="0.6" class="mt-2 shrink-0 text-ink-faint" aria-hidden="true" />
                </button>
              </div>
            </article>
          </div>
        </div>

        <template v-else>
          <div class="flex gap-1 overflow-x-auto pb-1" role="tablist" aria-label="Días de la semana">
            <button v-for="day in visibleDays" :key="day.date" type="button" role="tab"
              :aria-selected="selectedDate === day.date"
              class="flex min-h-14 min-w-18 flex-col items-center justify-center rounded-xl border px-2 text-xs transition-colors"
              :class="selectedDate === day.date
                ? 'border-action bg-action/10 font-bold text-action-strong '
                : 'border-line text-ink-muted hover:bg-surface-raised border-line text-ink-muted hover:bg-surface-hover'"
              @click="selectedDate = day.date">
              <span class="text-2xs font-bold uppercase tracking-wider">{{ day.label.slice(0, 3) }}</span>
              <span class="text-base font-black">{{ day.shortDate.split(' ')[0] }}</span>
              <span class="mt-0.5 h-1.5 w-1.5 rounded-full"
                :class="plannedMealsFor(day.date) > 0 ? 'bg-action' : 'bg-line-strong bg-line-strong'"></span>
            </button>
          </div>

          <article v-if="selectedDay" class="card overflow-hidden">
            <header class="flex items-center justify-between gap-3 border-b border-line-soft px-4 py-3 border-line">
              <div>
                <p class="text-2xs font-bold uppercase tracking-wider text-ink-faint">
                  {{ selectedDay.label }} {{ selectedDay.shortDate }}
                </p>
                <p class="text-sm font-bold text-ink">Comidas del día</p>
              </div>
              <div class="flex items-center gap-2">
                <p class="text-xs text-ink-faint">
                  {{ plannedMealsFor(selectedDay.date) }} {{ plannedMealsFor(selectedDay.date) === 1 ? 'comida' : 'comidas' }}
                </p>
                <IconButton label="Intercambiar día" icon="hi-switch-horizontal" size="sm"
                  @click="openSwap(selectedDay.date)" />
                <IconButton v-if="plannedMealsFor(selectedDay.date) > 0" label="Vaciar día" icon="hi-trash"
                  variant="danger" size="sm" @click="requestClearDay(selectedDay.date)" />
              </div>
            </header>
            <div class="divide-y divide-line-soft">
              <button v-for="meal in activeMealTypes" :key="meal.value" type="button"
                class="flex w-full items-start gap-3 px-4 py-3 text-left transition-colors hover:bg-surface-hover/30"
                @click="openEntry(selectedDay.date, meal.value)">
                <MealThumb :meal="meal.value" :title="entryFor(selectedDay.date, meal.value) ? entryTitle(entryFor(selectedDay.date, meal.value)!) : null"
                  :kind="entryFor(selectedDay.date, meal.value)?.kind ?? null"
                  :image-url="entryFor(selectedDay.date, meal.value)?.recipe?.image_url ?? null" size="md"
                  :muted="!entryFor(selectedDay.date, meal.value)" />
                <div class="min-w-0 flex-1">
                  <p class="text-2xs font-bold uppercase tracking-wider text-ink-faint">{{ meal.label }}</p>
                  <template v-if="entryFor(selectedDay.date, meal.value)">
                    <div class="mt-0.5 flex flex-wrap items-center gap-1.5">
                      <p class="truncate text-sm font-semibold text-ink">
                        {{ entryTitle(entryFor(selectedDay.date, meal.value)!) }}
                      </p>
                      <span v-if="entryIsAi(entryFor(selectedDay.date, meal.value))"
                        class="rounded-full bg-ai/10 px-1.5 py-0.5 text-2xs font-bold uppercase tracking-wide text-ai bg-ai/10 text-ai">
                        ✦ IA
                      </span>
                      <span v-if="entryFor(selectedDay.date, meal.value)!.kind !== 'recipe'"
                        class="rounded-full bg-warning/10 px-1.5 py-0.5 text-2xs font-bold uppercase tracking-wide text-warning bg-warning/10 text-warning">
                        {{ entryFor(selectedDay.date, meal.value)!.kind_label }}
                      </span>
                      <span v-if="entryFor(selectedDay.date, meal.value)!.status !== 'planned'"
                        class="rounded-full bg-surface-hover px-1.5 py-0.5 text-2xs font-bold uppercase tracking-wide text-ink-muted bg-surface-hover text-ink-soft">
                        {{ entryFor(selectedDay.date, meal.value)!.status_label }}
                      </span>
                    </div>
                    <p class="mt-0.5 text-2xs text-ink-faint">{{ entryMeta(entryFor(selectedDay.date, meal.value)!) }}</p>
                    <p v-if="entryDrinkTitle(entryFor(selectedDay.date, meal.value)!)" class="mt-0.5 text-2xs font-semibold text-action-strong ">
                      + {{ entryDrinkTitle(entryFor(selectedDay.date, meal.value)!) }}
                    </p>
                  </template>
                  <p v-else class="mt-1 text-sm text-ink-faint">Agregar comida</p>
                </div>
                <v-icon name="hi-chevron-right" scale="0.7" class="mt-3 shrink-0 text-ink-faint" aria-hidden="true" />
              </button>
            </div>
          </article>
        </template>
      </div>
    </div>

    <MenuEntrySheet v-if="entrySheet && menu" :entry="entrySheet.entry"
      :plan-date="entrySheet.date" :meal-type="entrySheet.mealType" :household-size="menu.settings.household_size"
      :recipes="recipes" :leftover-sources="leftoverSources" :leftover-sources-loading="leftoverSourcesLoading"
      :leftover-sources-error="leftoverSourcesError" :saving="savingEntry" :server-errors="entryErrors"
      @close="entrySheet = null" @save="saveEntry" @remove="removeEntry" />

    <MenuSettingsSheet v-if="settingsOpen && menu" :settings="menu.settings" :saving="savingSettings"
      @close="settingsOpen = false" @save="saveSettings" />

    <MenuChatSheet v-if="chatOpen" :messages="chatMessages" :preview="chatPreview" :has-pending="chatHasPending"
      :loading="chatLoading" :sending="chatSending" :applying="chatApplying" :error="chatError"
      @close="chatOpen = false" @send="handleChatSend" @apply="handleChatApply" />

    <MenuPreviewSheet v-if="previewOpen && preview" :preview="preview" :current="menu" :source="previewSource"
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

    <ConfirmDialog
      v-model="confirmClearOpen"
      :title="clearTitle"
      :message="clearMessage"
      confirm-text="Vaciar"
      :loading="clearing"
      @confirm="confirmClear" />

    <BaseBottomSheet v-if="actionsOpen" title="Más acciones" size="md" @close="actionsOpen = false">
      <div class="flex flex-col gap-2">
        <Button variant="outline" block @click="runAction(() => { settingsOpen = true; })">
          Configurar menú
        </Button>
        <Button variant="outline" block @click="runAction(() => openChat())">
          Ajustar por chat
        </Button>
        <Button variant="outline" block @click="runAction(() => openBudget())">
          Presupuesto de comida
        </Button>
        <Button variant="outline" block @click="runAction(goToRecipes)">
          Recetario
        </Button>
        <Button variant="outline" block @click="runAction(goToHabitsPlan)">
          Compra por hábitos
        </Button>
        <Button variant="outline" block :loading="sharingImage" :disabled="sharingImage"
          @click="runAction(() => shareMenuImage())">
          {{ sharingImage ? 'Generando imagen…' : 'Compartir imagen' }}
        </Button>
        <Button variant="outline" block @click="runAction(() => openSwap())">
          Intercambiar días
        </Button>
        <Button variant="outline" block @click="runAction(() => openSavedMoveMeal())">
          Mover comida
        </Button>
        <Button variant="danger-outline" block @click="runAction(() => requestClearWeek())">
          Vaciar semana
        </Button>
      </div>
    </BaseBottomSheet>
  </section>
</template>

<script lang="ts" setup>
import { useMenuView } from "@/views/shopping/menu/useMenuView";
import BaseBottomSheet from "@/components/BaseBottomSheet.vue";
import Button from "@/components/Button.vue";
import ConfirmDialog from "@/components/ConfirmDialog.vue";
import IconButton from "@/components/IconButton.vue";
import FoodBudgetSheet from "@/views/shopping/components/FoodBudgetSheet.vue";
import MealThumb from "@/views/shopping/components/MealThumb.vue";
import MenuChatSheet from "@/views/shopping/components/MenuChatSheet.vue";
import MenuDaySwapSheet from "@/views/shopping/components/MenuDaySwapSheet.vue";
import MenuEntrySheet from "@/views/shopping/components/MenuEntrySheet.vue";
import MenuMoveMealSheet from "@/views/shopping/components/MenuMoveMealSheet.vue";
import MenuPendingList from "@/views/shopping/components/MenuPendingList.vue";
import MenuPreviewSheet from "@/views/shopping/components/MenuPreviewSheet.vue";
import MenuRecipePickerSheet from "@/views/shopping/components/MenuRecipePickerSheet.vue";
import MenuSettingsSheet from "@/views/shopping/components/MenuSettingsSheet.vue";
import MenuToolbar from "@/views/shopping/components/MenuToolbar.vue";

const {
  menu,
  recipes,
  loading,
  error,
  weekStart,
  selectedDate,
  viewMode,
  suggestionVisible,
  entrySheet,
  leftoverSources,
  leftoverSourcesLoading,
  leftoverSourcesError,
  settingsOpen,
  savingEntry,
  savingSettings,
  reprogramming,
  entryErrors,
  activeMealTypes,
  allPlanDays,
  visibleDays,
  selectedDay,
  weekIsPast,
  weekGridClass,
  weekRangeLabel,
  entryFor,
  plannedMealsFor,
  adherence,
  pendingMeals,
  entryTitle,
  entryDrinkTitle,
  entryIsAi,
  entryMeta,
  load,
  selectWeek,
  changeWeek,
  goToCurrentWeek,
  openEntry,
  saveEntry,
  removeEntry,
  saveSettings,
  reprogram,
  suggesting,
  preview,
  previewSource,
  previewOpen,
  applyingPreview,
  previewError,
  previewAlternativeLoading,
  pickerOpen,
  pickerMeal,
  pickerMealLabel,
  chatOpen,
  previewChatMessages,
  previewChatSending,
  previewChatError,
  chatMessages,
  chatPreview,
  chatHasPending,
  chatLoading,
  chatSending,
  chatApplying,
  chatError,
  openChat,
  handleChatSend,
  handleChatApply,
  suggestWeek,
  openRecipePicker,
  selectPreviewRecipe,
  cancelPreview,
  handlePreviewAlternative,
  handlePreviewChat,
  handlePreviewSwapDay,
  handlePreviewMoveMeal,
  removePreviewEntry,
  clearPreviewDay,
  clearPreviewWeek,
  applyPreview,
  actionsOpen,
  budgetOpen,
  sharingImage,
  swapOpen,
  swapping,
  swapError,
  swapDate,
  moveMealOpen,
  moveMealSource,
  moveMealType,
  movingMeal,
  moveMealError,
  savedDragOver,
  budget,
  budgetCategories,
  budgetCategoriesLoading,
  budgetCategoriesError,
  savingBudget,
  loadBudgetCategories,
  confirmClearOpen,
  clearing,
  clearTitle,
  clearMessage,
  runAction,
  goToRecipes,
  goToHabitsPlan,
  openSwap,
  openPreviewSwap,
  handleSwap,
  openPreviewMoveMeal,
  openSavedMoveMeal,
  handleMoveMeal,
  startSavedMealDrag,
  dropSavedMeal,
  startSavedDayDrag,
  dropSavedDay,
  clearSavedDrag,
  requestClearWeek,
  requestClearDay,
  confirmClear,
  openBudget,
  saveBudgetSettings,
  shareMenu,
  shareMenuImage,
  openShoppingList
} = useMenuView();
</script>
