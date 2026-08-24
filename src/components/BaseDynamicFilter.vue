<template>
  <div class="space-y-6">
    <div :class="gridClass" class="gap-6">
      <div v-for="item in config" :key="item.key" :class="[item.colSpan || 'col-span-1', 'space-y-2']">
        <label v-if="item.label" class="text-[10px] uppercase font-bold tracking-widest text-gray-400 ml-1">
          {{ item.label }}
        </label>
        
        <!-- Select -->
        <template v-if="item.type === 'select'">
          <select 
            v-model="model[item.key]" 
            class="form-input rounded-xl border-gray-200 dark:border-neutral-700 bg-gray-50/50 dark:bg-neutral-900/50 focus:ring-primary focus:border-primary w-full h-[42px] transition-all text-sm"
            v-bind="item.props"
          >
            <option v-for="opt in item.options" :key="opt.id" :value="opt.id">
              {{ opt.name }}
            </option>
          </select>
        </template>

        <!-- Vue Select -->
        <template v-else-if="item.type === 'v-select'">
          <v-select
            v-model="model[item.key]"
            :options="item.options"
            :label="item.props?.label || 'name'"
            :reduce="item.props?.reduce || ((option: any) => option.id)"
            class="modern-select"
            v-bind="item.props"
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
              class="modern-datepicker"
              v-bind="item.props"
            />
          </div>
        </template>

        <!-- Money Input -->
        <template v-else-if="item.type === 'money'">
          <money3 
            v-model="model[item.key]"
            class="form-input rounded-xl border-gray-200 dark:border-neutral-700 bg-gray-50/50 dark:bg-neutral-900/50 focus:ring-primary focus:border-primary w-full h-[42px] text-sm"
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
            class="form-input rounded-xl border-gray-200 dark:border-neutral-700 bg-gray-50/50 dark:bg-neutral-900/50 focus:ring-primary focus:border-primary w-full h-[42px] text-sm"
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
</script>

<style>
.modern-datepicker {
    --dp-border-radius: 12px;
    --dp-input-padding: 10px 12px;
    --dp-font-size: 14px;
}

.modern-select .vs__dropdown-toggle {
    border-radius: 12px;
    background: rgba(249, 250, 251, 0.5);
    border-color: #e5e7eb;
    height: 42px;
    font-size: 14px;
}

.dark .modern-select .vs__dropdown-toggle {
    background: rgba(23, 23, 23, 0.5);
    border-color: #404040;
}

.modern-select .vs__search::placeholder {
  color: #9ca3af;
}
</style>
