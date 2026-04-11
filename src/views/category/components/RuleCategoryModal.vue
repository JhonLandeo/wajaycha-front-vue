<template>
  <Modal @close="closeModal" :title="'Reglas'" :hide-footer="true" :loading="loadingData">
    <template #body>
      <div class="border-b border-gray-200">
        <ul class="flex flex-wrap -mb-px text-sm font-medium text-center text-gray-500 dark:text-gray-400">
          <li class="me-2">
            <button @click.prevent="changeTab('assigned')"
              class="inline-flex items-center justify-center p-4  border-2 border-gray rounded-t-lg"
              :class="{ ' text-black bg-green-500': currentTab == 'assigned' }" aria-current="page">
              <v-icon fill="warning" name="md-rule-round" />Reglas asignadas
            </button>
          </li>
          <li class="me-2">
            <button @click.prevent="changeTab('suggestion')"
              class="inline-flex items-center justify-center p-4 border-2 border-gray rounded-t-lg"
              :class="{ ' text-black bg-green-500': currentTab == 'suggestion' }" aria-current="page">
              <v-icon name="fc-idea" /> Sugerencias
            </button>
          </li>
        </ul>
      </div>

      <Table :fields="currentTab == 'assigned' ? fieldsRules : fieldsSuggestions"
        :fetch-data="currentTab == 'assigned' ? getRulesAssigned : getSuggestions" ref="tableTabRef" :key="currentTab">
        <template #cell(actions)="{ row }">
          <div class="flex gap-5">
            <button v-if="currentTab == 'suggestion'" @click.prevent="syncRule(row)" v-tooltip="'Agregar regla'">
              <v-icon fill="green" name="ri-checkbox-circle-line" />
            </button>
            <button v-if="currentTab == 'assigned'" @click.prevent="toast.info('Funcionalidad en desarrollo')"
              v-tooltip="'Eliminar regla'">
              <v-icon fill="red" name="fa-trash-alt" />
            </button>
          </div>

        </template>
      </Table>

    </template>
  </Modal>
</template>
<script lang="ts" setup>
import Modal from "@/components/ModalDialog.vue";
import Table from "@/components/TablePaginate.vue";

import { ref, type ComponentPublicInstance, type Ref } from "vue";
import type TablePaginate from "@/components/TablePaginate.vue";
import CategoryRepository from "@/repositories/CategoryRepository";
import { useToast } from "vue-toastification";

const props = defineProps<{
  categoryId: number;
}>();

const toast = useToast();
const currentTab = ref("assigned");
const loadingData = ref(false);
const paginate = ref({});
const tableTabRef = ref<ComponentPublicInstance<typeof TablePaginate> | null>(null);

const fieldsRules = [
  {
    name: "Descripcion",
    key: "description",
  },
  {
    name: "Acciones",
    key: "actions",
  },
];

const fieldsSuggestions = [
  {
    name: "Descripcion",
    key: "description",
  },
  {
    name: "Acciones",
    key: "actions",
  },
];

const emit = defineEmits<{
  (e: "update:ruleModal", value: boolean): void;
}>();

const getRulesAssigned = async (ctx = { per_page: 10, page: 1 }) => {
  try {
    const params = {
      per_page: ctx.per_page,
      page: ctx.page,
      category_id: props.categoryId
    }
    const { data } = await CategoryRepository.getRules(props.categoryId, params);
    paginate.value = data;
    return data;
  } catch (error) {
    toast.error("Error al obtener las reglas asignadas", {
      timeout: 2000
    });
  }

};

const getSuggestions = async (ctx = { per_page: 10, page: 1 }) => {
  try {
    const params = {
      per_page: ctx.per_page,
      page: ctx.page,
      category_id: props.categoryId
    }
    const { data } = await CategoryRepository.getSuggestions(props.categoryId, params);
    paginate.value = data;
    return data;
  } catch (error) {
    toast.error("Error al obtener las sugerencias de reglas", {
      timeout: 2000
    });
  }

};

const changeTab = (assigned: string) => {
  currentTab.value = assigned;
}

const syncRule = async (rules: object) => {
  try {
    await CategoryRepository.syncRule(props.categoryId, { detail_id: (rules as any).id });
    toast.success("Regla sincronizada exitosamente", {
      timeout: 2000
    });
    if (tableTabRef.value) {
      (tableTabRef.value as ComponentPublicInstance<typeof TablePaginate> | null)?.refresh();
    }
  } catch (error) {
    toast.error("Error al sincronizar la regla", {
      timeout: 2000
    });
  }

}

const closeModal = () => {
  emit("update:ruleModal", false);
};
</script>