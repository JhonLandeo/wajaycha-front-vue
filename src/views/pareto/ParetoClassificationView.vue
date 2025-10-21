<template>
  <div class=" p-5">

    <div>
      <button class="btn-primary" @click="openModal('create')">
        Agregar
      </button>
    </div>
    <div>
      <Table :fields="fields" :fetch-data="getParetoClassification" ref="tableRef">
        <template #cell(actions)="{ row }">
          <div class="flex gap-5">
            <button @click="openModal('edit', row)">
              <v-icon fill="orange" name="fa-edit" />
            </button>
            <button @click="deleteParetoClassification(row.id)"><v-icon fill="red" name="fa-trash-alt" /></button>
          </div>
        </template>
        <template #cell(percentage)="{ row }">
          <span>{{ row.percentage }}%</span>
        </template>
      </Table>
      <Modal v-if="modal" @close="modal = false" :title="'Crear pareto'" @ok="createOrUpdateParetoClassification">
        <template #body>
          <form class="mx-auto">
            <label for="email-address-icon" class="block mb-2 text-sm font-medium text-gray-900 ">Nombre</label>

            <input v-model="name" type="text" class="form-input" placeholder="Fijo" />

            <label for="email-address-icon" class="block mb-2 text-sm font-medium text-gray-900 ">Porcentaje</label>

            <input v-model="percentage" type="number" class="form-input" placeholder="20" />
          </form>
        </template>
      </Modal>
    </div>
  </div>
</template>
<script lang="ts" setup>
import Modal from "@/components/ModalDialog.vue";
import { onMounted, ref, type ComponentPublicInstance, type Ref } from "vue";
import type TablePaginate from "@/components/TablePaginate.vue";
import Swal from 'sweetalert2';
import { useToast } from "vue-toastification";
import Table from "@/components/TablePaginate.vue";
import ParetoClassificationRepository from "@/repositories/ParetoClassificationRepository";
import type { IParetoClassificationContext } from "@/repositories/interfaces/IParetoClassification";
const toast = useToast();
const modal = ref(false);
const name: Ref<string> = ref("");
const percentage: Ref<number> = ref(0);
const id: Ref<number> = ref(0);
const typeAction: Ref<string> = ref("");
const tableRef = ref<ComponentPublicInstance<typeof TablePaginate> | null>(null);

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

const createOrUpdateParetoClassification = async () => {
  if (typeAction.value == 'create') await ParetoClassificationRepository.store({ name: name.value, percentage: percentage.value });
  else await ParetoClassificationRepository.update(id.value, { name: name.value, percentage: percentage.value });
  toast.success("Registro creado exitosamente", {
    timeout: 2000
  });
  modal.value = false;
  if (tableRef.value) {
    (tableRef.value as ComponentPublicInstance<typeof TablePaginate> | null)?.refresh();
  }
};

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

const openModal = (type: string, data?: { id: number, name: string, percentage: number }) => {
  modal.value = true;
  typeAction.value = type;
  if (type === 'create') {
    name.value = '';
    percentage.value = 0;
    id.value = 0;
  } else if (data) {
    name.value = data.name;
    percentage.value = data.percentage;
    id.value = data.id;
  }
}


onMounted(() => {
  getParetoClassification();
});
</script>