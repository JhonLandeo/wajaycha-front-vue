<template>
    <div class=" p-5">
        <div class="flex gap-5">
            <button class="btn-primary" @click="openModal()">
                Importar PDF
            </button>
            <button class="btn-primary" @click="openModalYape()">
                Importar Yape
            </button>
        </div>
        <div>
            <Table :fields="fields" :fetch-data="myProvider" ref="tableRef">
                <!--
                  Cinco columnas de las que sólo se mira una: el estado. Abajo
                  de `md` eso es una lista, no una tabla — el mismo criterio
                  que en movimientos, y por el mismo motivo.
                -->
                <template v-if="isMobile" #custom-display="{ items, loading }">
                    <div v-if="loading" class="flex flex-col items-center gap-3 p-10">
                        <div class="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent"></div>
                        <span class="font-medium text-gray-400">Cargando datos...</span>
                    </div>
                    <ul v-else-if="items.length" class="divide-y divide-gray-100 dark:divide-neutral-700">
                        <li v-for="item in (items as IImport[])" :key="item.id">
                            <ImportListRow :item="item" @download="downloadFile(item.id, item.name)" />
                        </li>
                    </ul>
                    <div v-else class="p-10 text-center text-gray-400">
                        <v-icon name="hi-database" scale="2" class="mb-2 opacity-20" />
                        <p>No hay datos disponibles.</p>
                    </div>
                </template>

                <template #cell(file)="{ row }">
                    <button v-tooltip="`${row.name}`" @click="downloadFile(row.id, row.name)">
                        <v-icon :name="fileIcon(row.extension)" />
                    </button>
                </template>
                <template #cell(financial_name)="{ row }">
                    <span v-if="row.payment_service">({{ row.payment_service }})</span>
                    <span v-if="row.financial_entity">{{ row.financial_entity }}</span>
                </template>
                <!--
                  Este mapa pintaba `error` y `canceled`, que `ImportStatus` no
                  emite, y NO pintaba `failed`, que sí —5 filas en la base—. La
                  única importación que urge mirar era la única sin color. El
                  mapa vive ahora en un solo lugar, tipado contra el enum.
                -->
                <template #cell(status)="{ row }">
                    <ImportStatusBadge :status="row.status" :label="row.status_label" />
                </template>
            </Table>

        </div>
    </div>
    <Modal v-if="modal" @close="modal = false" :title="'Importar PDF'" @ok="onPdfSubmit" :loading="loadingData">
        <template #body>

            <form class="mx-auto">
                <label for="financialSelected" class="block mb-2 text-sm font-medium text-gray-900  mt-5">Banco</label>
                <BaseSelect v-model="financialSelected" :options="financialOptions" input-id="financialSelected"
                    class="w-full" :invalid="Boolean(pdfErrors.financialSelected)" aria-label="Banco" />
                <span class="text-xs text-red-500 mt-1" v-if="pdfErrors.financialSelected">{{
                    pdfErrors.financialSelected
                    }}</span>

                <label for="pdfFile" class="block mb-2 text-sm font-medium text-gray-900  mt-5">Archivo</label>
                <input id="pdfFile" @change="handlePdfFileChange" type="file" class="form-input"
                    :class="{ 'border-red-500': pdfErrors.file }" />
                <span class="text-xs text-red-500 mt-1" v-if="pdfErrors.file">{{ pdfErrors.file }}</span>

                <label for="pdfPassword" class="block mb-2 text-sm font-medium text-gray-900  mt-5">Contraseña</label>
                <input id="pdfPassword" type="text" v-model="pdfPassword" class="form-input" />
            </form>
        </template>
    </Modal>

    <Modal v-if="modalYape" @close="modalYape = false" :title="'Import Report Yape'" @ok="onYapeSubmit"
        :loading="loadingData">
        <template #body>

            <form class="mx-auto">
                <label for="yapeFile" class="block mb-2 text-sm font-medium text-gray-900  mt-5">Archivo</label>
                <input id="yapeFile" @change="handleYapeFileChange" type="file" class="form-input"
                    :class="{ 'border-red-500': yapeErrors.file }" />
                <span class="text-xs text-red-500 mt-1" v-if="yapeErrors.file">{{ yapeErrors.file }}</span>
            </form>
        </template>
    </Modal>
</template>
<script lang="ts" setup>
import { computed, onMounted, ref, type ComponentPublicInstance } from "vue";
import Table from "@/components/TablePaginate.vue";
import BaseSelect from "@/components/BaseSelect.vue";
import Modal from "@/components/ModalDialog.vue";
import type TablePaginate from "@/components/TablePaginate.vue";
import ImportListRow from "@/views/import/components/ImportListRow.vue";
import ImportStatusBadge from "@/views/import/components/ImportStatusBadge.vue";
import { useImports } from "@/composables/useImports";
import { fileIcon } from "@/utils/fileHelpers";
import { useIsMobile } from "@/composables/useMediaQuery";
import type { IImport } from "@/interfaces/IImport";

const tableRef = ref<ComponentPublicInstance<typeof TablePaginate> | null>(null);
const loadingData = ref(false);
const isMobile = useIsMobile();

const onRefreshTable = () => {
    tableRef.value?.refresh();
};

const {
    modal,
    modalYape,
    financial,
    financialSelected,
    pdfPassword,
    pdfErrors,
    yapeErrors,
    myProvider,
    getBank,
    getService,
    openModal,
    openModalYape,
    handlePdfFileChange,
    handleYapeFileChange,
    onPdfSubmit,
    onYapeSubmit,
    downloadFile
} = useImports(onRefreshTable);

const financialOptions = computed(() => financial.value.map((item) => ({ value: item.id, label: item.name })));

const fields = [
    { name: "Archivo", key: "file" },
    { name: "Nombre", key: "name" },
    { name: "Financiera", key: "financial_name" },
    { name: "Estado", key: "status" },
    { name: "Fecha de creación", key: "created_at" },
];

onMounted(async () => {
    loadingData.value = true;
    try {
        await Promise.all([getBank(), getService()]);
    } finally {
        loadingData.value = false;
    }
});
</script>