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
                <template #cell(file)="{ row }">
                    <button v-tooltip="`${row.name}`" @click="downloadFile(row.id, row.name)">
                        <v-icon :name="iconExtension(row.extension)" />
                    </button>
                </template>
                <template #cell(financial_name)="{ row }">
                    <span v-if="row.payment_service">({{ row.payment_service }})</span>
                    <span v-if="row.financial_entity">{{ row.financial_entity }}</span>
                </template>
                <template #cell(status)="{ row }">
                    <span :class="{
                        'text-green-500': row.status === 'completed',
                        'text-red-500': row.status === 'error',
                        'text-yellow-500': row.status === 'pending',
                        'text-gray-500': row.status === 'canceled',
                        'text-blue-500': row.status === 'processing',
                    }">
                        {{ row.status_label }}
                    </span>
                </template>
            </Table>

        </div>
    </div>
    <Modal v-if="modal" @close="modal = false" :title="'Importar PDF'" @ok="onPdfSubmit" :loading="loadingData">
        <template #body>

            <form class="mx-auto">
                <label for="financialSelected" class="block mb-2 text-sm font-medium text-gray-900  mt-5">Banco</label>
                <select id="financialSelected" class="form-input" v-model="financialSelected"
                    :class="{ 'border-red-500': pdfErrors.financialSelected }">
                    <option v-for="(item, index) in financial" :key="index" :value="item.id"> {{ item.name }}
                    </option>
                </select>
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
import { onMounted, ref, type ComponentPublicInstance } from "vue";
import Table from "@/components/TablePaginate.vue";
import Modal from "@/components/ModalDialog.vue";
import type TablePaginate from "@/components/TablePaginate.vue";
import { useImports } from "@/composables/useImports";

const tableRef = ref<ComponentPublicInstance<typeof TablePaginate> | null>(null);
const loadingData = ref(false);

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

const fields = [
    { name: "Archivo", key: "file" },
    { name: "Nombre", key: "name" },
    { name: "Financiera", key: "financial_name" },
    { name: "Estado", key: "status" },
    { name: "Fecha de creación", key: "created_at" },
];

const iconExtension = (extension: string) => {
    switch (extension.toLocaleLowerCase()) {
        case 'pdf': return 'vi-file-type-pdf';
        case 'xls':
        case 'xlsx': return 'vi-file-type-excel2';
        case 'doc':
        case 'docx': return 'vi-file-type-doc';
        default: return 'file';
    }
};

onMounted(async () => {
    loadingData.value = true;
    try {
        await Promise.all([getBank(), getService()]);
    } finally {
        loadingData.value = false;
    }
});
</script>