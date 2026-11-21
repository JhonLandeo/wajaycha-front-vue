<template>
  <div>
    <div class="mb-3 flex flex-wrap items-stretch gap-2">
      <Button
        variant="ghost"
        class="flex-1 !justify-start border border-transparent hover:border-action/20"
        @click="expanded = !expanded">
        <template #leading>
          <v-icon :name="expanded ? 'hi-chevron-down' : 'hi-chevron-right'" scale="0.95" />
        </template>
        {{ budgetedCount }} categorías mensuales
      </Button>
      <Button
        v-if="unbudgetedCount > 0"
        variant="soft"
        size="sm"
        class="shrink-0"
        :pressed="showUnbudgeted"
        :title="showUnbudgeted ? 'Ocultar categorías sin presupuesto' : 'Mostrar categorías sin presupuesto; su gasto ya está incluido en el total de la banda'"
        @click="toggleUnbudgeted">
        <template #leading>
          <v-icon :name="showUnbudgeted ? 'hi-x' : 'hi-plus'" scale="0.8" />
        </template>
        {{ showUnbudgeted ? 'Ocultar' : addLabel(unbudgetedCount, unbudgetedSpent) }}
      </Button>
    </div>

    <div v-show="expanded" class="flex flex-col min-h-24">
      <draggable v-model="shownCategories" group="categories" item-key="id"
        class="flex-1 space-y-2" ghost-class="opacity-50"
        drag-class="rotate-2" @change="onDragChange">
        <template #item="{ element }">
          <div
            class="flex min-w-0 items-center justify-between p-3 bg-surface-raised rounded-lg border border-line-soft cursor-move hover:bg-surface hover:shadow-sm transition-all group/item">
            <div class="flex min-w-0 items-center gap-3 flex-1">
              <v-icon name="hi-menu" scale="0.8"
                class="shrink-0 text-ink-faint opacity-0 group-hover/item:opacity-100 transition-opacity" />
              <div class="min-w-0 flex-1">
                <template v-if="editingId === element.id">
                  <InlineBudgetEditor v-model:name="editingName" v-model:budget="editingBudget"
                    :loading="loadingInline" :period="element.budget_period"
                    @save="saveInline(element)" @cancel="cancelInline" />
                </template>
                <template v-else>
                  <div class="flex min-w-0 items-center gap-2">
                    <p class="min-w-0 truncate text-sm font-semibold text-ink-soft cursor-pointer hover:text-action-strong transition-colors"
                      @click="emit('edit-category', element)">
                      {{ element.name }}
                    </p>
                    <IconButton
                      size="sm"
                      icon="oi-eye"
                      :label="`Ver movimientos de ${element.name}`"
                      tone="info"
                      @mousedown.stop
                      @click="emit('view-transactions', element)" />
                  </div>
                  <div class="mt-1">
                    <div class="flex items-center gap-1.5 cursor-pointer group/budget"
                      :title="`Editar el presupuesto mensual de ${element.name}`"
                      @click.stop="startInline(element)">
                      <v-icon
                        :name="statusIcon(categoryStatus(element))"
                        :class="statusIconClass(categoryStatus(element))"
                        :title="statusLabel(categoryStatus(element))"
                        :aria-label="statusLabel(categoryStatus(element))"
                        role="img"
                        scale="0.8" />
                      <p
                        class="text-2xs text-ink-muted font-bold group-hover/budget:text-action-strong transition-colors">
                        <span class="text-ink-soft">{{ formatCurrency(element.spent) }}</span>
                        <span v-if="hasBudget(element)" class="normal-case font-medium">&nbsp;de {{ formatCurrency(element.budget_in_window) }}</span>
                        <span v-else class="normal-case font-medium">&nbsp;Sin presupuesto</span>
                      </p>
                      <v-icon name="fa-edit" scale="0.6"
                        class="text-ink-faint group-hover/item:text-warning transition-colors" />
                    </div>
                  </div>
                </template>
              </div>
            </div>
            <div class="text-right" v-if="editingId !== element.id">
              <p class="text-xs font-bold text-action-strong">{{ shareOfBand(element) }}%</p>
              <p class="text-2xs text-ink-faint">del grupo</p>
            </div>
          </div>
        </template>
        <template #footer>
          <div v-if="shownCategories.length === 0"
            class="text-center py-8 text-ink-faint text-xs border-2 border-dashed border-line-soft rounded-lg bg-surface-raised/50 mt-2">
            Arrastra categorías aquí
          </div>
        </template>
      </draggable>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, ref, watch } from "vue";
import draggable from "vuedraggable";
import CategoryRepository from "@/repositories/CategoryRepository";
import { useToast } from "vue-toastification";
import Button from "@/components/Button.vue";
import IconButton from "@/components/IconButton.vue";
import InlineBudgetEditor from "@/views/pareto/components/InlineBudgetEditor.vue";
import { statusIcon, statusIconClass, statusLabel } from "@/views/pareto/paretoStatus";
import { describeBand, usagePercentage } from "@/utils/paretoBand";
import type { IParetoCategory } from "@/interfaces/IPareto";

const props = defineProps<{
  categories: IParetoCategory[];
  bandId: number;
  budget: number;
}>();

const emit = defineEmits<{
  "edit-category": [category: IParetoCategory];
  "view-transactions": [category: IParetoCategory];
  refresh: [];
  "category-reassigned": [payload: { categoryId: number; newParetoId: number }];
}>();

const toast = useToast();
const expanded = ref(true);
const showUnbudgeted = ref(false);
const editingId = ref<number | null>(null);
const editingName = ref("");
const editingBudget = ref(0);
const loadingInline = ref(false);

const hasBudget = (category: IParetoCategory) =>
  Number.isFinite(category.budget_in_window) && category.budget_in_window > 0;

const categories = ref<IParetoCategory[]>([...props.categories]);
const shownCategories = ref<IParetoCategory[]>(categories.value.filter(hasBudget));

const budgetedCount = computed(() => categories.value.filter(hasBudget).length);
const unbudgetedCount = computed(() => categories.value.length - budgetedCount.value);
const unbudgetedSpent = computed(() =>
  categories.value.filter((category) => !hasBudget(category))
    .reduce((sum, category) => sum + Number(category.spent || 0), 0)
);

const resetShown = () => {
  shownCategories.value = showUnbudgeted.value
    ? [...categories.value]
    : categories.value.filter(hasBudget);
};

const toggleUnbudgeted = () => {
  showUnbudgeted.value = !showUnbudgeted.value;
  resetShown();
};

const startInline = (category: IParetoCategory) => {
  editingId.value = category.id;
  editingName.value = category.name;
  editingBudget.value = category.monthly_budget;
};

const cancelInline = () => {
  editingId.value = null;
};

const saveInline = async (category: IParetoCategory) => {
  if (loadingInline.value) return;

  loadingInline.value = true;
  try {
    await CategoryRepository.update(category.id, {
      name: editingName.value,
      monthly_budget: editingBudget.value,
      type: category.type,
      pareto_classification_id: props.bandId,
    });
    toast.success("Categoría actualizada");
    editingId.value = null;
    emit("refresh");
  } catch (error) {
    console.error("Error updating category inline:", error);
    toast.error("Error al actualizar la categoría");
  } finally {
    loadingInline.value = false;
  }
};

watch(() => props.categories, (next) => {
  categories.value = [...next];
  resetShown();
}, { deep: true });

interface DragChangeEvent {
  added?: { element: IParetoCategory };
}

const onDragChange = (evt: DragChangeEvent) => {
  if (evt.added) {
    emit("category-reassigned", {
      categoryId: evt.added.element.id,
      newParetoId: props.bandId,
    });
  }
};

const formatCurrency = (value: number) =>
  new Intl.NumberFormat("es-PE", { style: "currency", currency: "PEN" }).format(value);

const addLabel = (count: number, spent: number) =>
  spent > 0 ? `Agregar (${count} · ${formatCurrency(spent)})` : `Agregar (${count})`;

const shareOfBand = (category: IParetoCategory) => {
  if (!props.budget) return 0;
  return ((category.budget_in_window * 100) / props.budget).toFixed(1);
};

const categoryStatus = (category: IParetoCategory) =>
  describeBand(category.spent, category.budget_in_window, usagePercentage(category.spent, category.budget_in_window)).status;
</script>
