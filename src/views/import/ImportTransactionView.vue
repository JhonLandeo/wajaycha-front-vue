<template>
    <div class=" p-5">
        <div class="flex gap-5">
            <Button @click="openModal()">
                Importar PDF
            </Button>
            <Button @click="openModalYape()">
                Importar Yape
            </Button>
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
                        <div class="h-8 w-8 animate-spin rounded-full border-4 border-action-solid border-t-transparent"></div>
                        <span class="font-medium text-ink-faint">Cargando datos...</span>
                    </div>
                    <ul v-else-if="items.length" class="divide-y divide-line-soft">
                        <li v-for="item in (items as IImport[])" :key="item.id">
                            <ImportListRow :item="item" @download="downloadFile(item.id, item.name)" />
                        </li>
                    </ul>
                    <EmptyState v-else icon="hi-database" title="No hay datos disponibles." compact />
                </template>

                <template #cell(file)="{ row }">
                    <IconButton size="sm" variant="ghost" :icon="fileIcon(row.extension)"
                        :label="`Descargar ${row.name}`" v-tooltip="`${row.name}`"
                        @click="downloadFile(row.id, row.name)" />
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

            <form class="mx-auto space-y-4">
                <Field label="Banco" input-id="financialSelected" :error="pdfErrors.financialSelected">
                    <template #default="{ id, invalid }">
                        <BaseSelect v-model="financialSelected" :options="financialOptions" :input-id="id"
                            class="w-full" :invalid="invalid" aria-label="Banco" />
                    </template>
                </Field>

                <Field label="Archivo" input-id="pdfFile" :error="pdfErrors.file">
                    <template #default="{ id, describedBy, invalid }">
                        <input :id="id" :aria-describedby="describedBy" :aria-invalid="invalid || undefined"
                            @change="handlePdfFileChange" type="file" class="form-input" />
                    </template>
                </Field>

                <Field label="Contraseña" input-id="pdfPassword">
                    <template #default="{ id }">
                        <input :id="id" type="text" v-model="pdfPassword" class="form-input" />
                    </template>
                </Field>
            </form>
        </template>
    </Modal>

    <Modal v-if="modalYape" @close="modalYape = false" :title="'Import Report Yape'" @ok="onYapeSubmit"
        :loading="loadingData">
        <template #body>

            <form class="mx-auto">
                <Field label="Archivo" input-id="yapeFile" :error="yapeErrors.file">
                    <template #default="{ id, describedBy, invalid }">
                        <input :id="id" :aria-describedby="describedBy" :aria-invalid="invalid || undefined"
                            @change="handleYapeFileChange" type="file" class="form-input" />
                    </template>
                </Field>
            </form>
        </template>
    </Modal>
</template>
<script lang="ts" setup>
import { computed, onMounted, ref, type ComponentPublicInstance } from "vue";
import Table from "@/components/TablePaginate.vue";
import BaseSelect from "@/components/BaseSelect.vue";
import Button from "@/components/Button.vue";
import EmptyState from "@/components/EmptyState.vue";
import Field from "@/components/Field.vue";
import IconButton from "@/components/IconButton.vue";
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
