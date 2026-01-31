<template>
  <div class="p-5">
    <div>
      <button class="btn-primary" @click="openModal(ActionType.CREATE)">
        Agregar
      </button>
    </div>
    <div>
      <Table :fields="fields" :fetch-data="getParetoClassification" ref="tableRef">
        <template #cell(actions)="{ row }">
          <div class="flex gap-5">
            <button @click="openModal(ActionType.EDIT, { id: row.id })">
              <v-icon fill="orange" name="fa-edit" />
            </button>
            <button @click="deleteParetoClassification(row.id)"><v-icon fill="red" name="fa-trash-alt" /></button>
          </div>
        </template>
        <template #cell(percentage)="{ row }">
          <span>{{ row.percentage }}%</span>
        </template>
      </Table>
    </div>
  </div>
  <EditOrCreateParetoModal v-if="modal" :typeAction="currentAction" :paretoId="currentParetoId" v-model:modal="modal"
    @saved="refreshTable()" />
</template>
<script lang="ts" setup>
import { onMounted, ref, type ComponentPublicInstance, type Ref } from "vue";

import Swal from 'sweetalert2';
import { useToast } from "vue-toastification";

import type TablePaginate from "@/components/TablePaginate.vue";
import Table from "@/components/TablePaginate.vue";
import EditOrCreateParetoModal from "@/views/pareto/components/EditOrCreateParetoModal.vue";
import ParetoClassificationRepository from "@/repositories/ParetoClassificationRepository";

import type { IParetoClassificationContext } from "@/repositories/interfaces/IParetoClassification";

enum ActionType {
  CREATE = 'create',
  EDIT = 'edit'
}

const toast = useToast();
const modal = ref(false);
const tableRef = ref<ComponentPublicInstance<typeof TablePaginate> | null>(null);
const currentParetoId: Ref<number> = ref(0);
const currentAction = ref<ActionType>(ActionType.CREATE);
const fields = [
  {
    name: "Nombre",
    key: "name",
  },
  {
    name: "Porcentaje",
    key: "percentage",
  },
  {
    name: "Acciones",
    key: "actions",
  },
];
const paginate = ref({});

const getParetoClassification = async (ctx: IParetoClassificationContext = { per_page: 10, page: 1 }) => {
  const params = {
    per_page: ctx.per_page,
    page: ctx.page
  }
  const { data } = await ParetoClassificationRepository.index(params);
  paginate.value = data;
  return data;
};

const deleteParetoClassification = async (id: number) => {
  const response = await Swal.fire({
    title: "Estas seguro",
    text: "¡No podrás revertir esto!",
    icon: "warning",
    showCancelButton: true,
  })
  if (response.isConfirmed) {

    await ParetoClassificationRepository.delete(id);
    toast.success("Registro eliminado correctamente", {
      timeout: 2000
    });
  }
  if (tableRef.value) {
    (tableRef.value as ComponentPublicInstance<typeof TablePaginate> | null)?.refresh();
  }
}

const openModal = (type: ActionType, data?: { id: number }) => {
  currentAction.value = type;
  currentParetoId.value = data?.id ?? 0;
  modal.value = true;
};

const refreshTable = () => {
  tableRef.value?.refresh();
};

onMounted(() => {
  getParetoClassification();
});
</script>