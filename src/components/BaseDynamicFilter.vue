<template>
  <div class="space-y-6" :class="{ 'filter-compact': compact }">
    <div :class="[gridClass, compact ? 'gap-2' : 'gap-6']">
      <div v-for="item in config" :key="item.key" :class="[item.colSpan || 'col-span-1', compact ? 'space-y-0' : 'space-y-2']">
        <label v-if="item.label && !compact" class="text-2xs uppercase font-bold tracking-widest text-ink-faint ml-1">
          {{ item.label }}
        </label>
        
        <!-- Select -->
        <template v-if="item.type === 'select' || item.type === 'v-select'">
          <BaseSelect
            v-model="model[item.key]"
            :options="toOptions(item)"
            :aria-label="item.label"
            class="modern-select"
            v-bind="selectProps(item)"
          />
        </template>

        <!-- Month Picker -->
        <template v-else-if="item.type === 'month-picker'">
          <div class="relative group">
            <VueDatePicker 
              v-model="model[item.key]" 
              month-picker 
              auto-apply 
              :dark="isDark"
              :aria-label="item.label"
              class="modern-datepicker"
              v-bind="item.props"
            />
          </div>
        </template>

        <!-- Money Input -->
        <template v-else-if="item.type === 'money'">
          <money3 
            v-model="model[item.key]"
            :aria-label="item.label"
            class="form-input rounded-xl border-line bg-surface-raised/50 focus:ring-action focus:border-action w-full h-11 text-sm"
            v-bind="item.props"
          />
        </template>

        <!-- Switch -->
        <template v-else-if="item.type === 'switch'">
          <BaseSwitch 
            v-model="model[item.key]" 
            :label="item.label" 
            v-bind="item.props" 
          />
        </template>

        <!-- Text Input -->
        <template v-else-if="item.type === 'text'">
          <input 
            v-model="model[item.key]"
            type="text"
            :aria-label="item.label"
            class="form-input rounded-xl border-line bg-surface-raised/50 focus:ring-action focus:border-action w-full h-11 text-sm"
            v-bind="item.props"
          />
        </template>
      </div>
    </div>
    
    <!-- Footer / Extra Slot for Search or buttons -->
    <slot name="footer"></slot>
  </div>
</template>

<script setup lang="ts">
import { computed, ref, onMounted, onUnmounted } from 'vue';
import BaseSelect from '@/components/BaseSelect.vue';
import BaseSwitch from '@/components/BaseSwitch.vue';

export interface FilterItem {
  key: string;
  label?: string;
  type: 'select' | 'v-select' | 'month-picker' | 'money' | 'switch' | 'text';
  colSpan?: string;
  /*
   * Mismo caso que `TablePaginate`: este filtro es generico. `model[item.key]`
   * es un booleano para un switch, una fecha para el month-picker y un numero
   * para un select, todo resuelto en runtime por la config que recibe.
   * Tiparlo de verdad es hacerlo un SFC generico sobre la forma del modelo;
   * hasta entonces, `any` describe lo que realmente pasa.
   */
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  options?: any[];
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  props?: any;
}

const props = defineProps<{
  config: FilterItem[];
  gridClass?: string;
  /** Oculta etiquetas y reduce el gap: para filtros que van en una barra de botones. */
  compact?: boolean;
}>();

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const model = defineModel<Record<string, any>>({ required: true });

const isDark = ref(false);

const updateTheme = () => {
  // Antes esto tambien consultaba `prefers-color-scheme`. Con `darkMode: 'class'`
  // eso es un error: la clase YA resuelve la preferencia del sistema cuando la
  // persona eligio 'sistema', y consultarla aparte hacia que este componente se
  // fuera al oscuro aunque hubiera elegido claro.
  isDark.value = document.documentElement.classList.contains('dark');
};

onMounted(() => {
  updateTheme();
  const observer = new MutationObserver(updateTheme);
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
  onUnmounted(() => observer.disconnect());
});

const gridClass = computed(() => props.gridClass || 'grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4');

interface FilterOption {
  id?: string | number | null;
  value?: string | number | null;
  name?: string;
  label?: string;
}

const toOptions = (item: FilterItem) =>
  (item.options ?? []).map((option: FilterOption) => ({
    value: option.value ?? option.id ?? null,
    label: String(option.label ?? option.name ?? '')
  }));

const selectProps = (item: FilterItem) => {
  const select = { ...(item.props ?? {}) };
  delete select.label;
  delete select.reduce;
  return select;
};
</script>

<style>
.modern-datepicker {
    --dp-border-radius: 12px;
    --dp-input-padding: 10px 12px;
    --dp-font-size: 14px;
}

.filter-compact .modern-select .vs__dropdown-toggle,
.filter-compact .modern-datepicker .dp__input {
    height: 40px;
    padding-top: 0;
    padding-bottom: 0;
}
</style>
