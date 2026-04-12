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
                        {{ row.status }}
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
import Table from "@/components/TablePaginate.vue";
import { onMounted, ref, type ComponentPublicInstance, type Ref } from "vue";
import ImportRepository from "@/repositories/ImportRepository";
import Modal from "@/components/ModalDialog.vue";
import { useAuthStore } from "@/stores/auth";
import { storeToRefs } from "pinia";
import { useToast } from "vue-toastification";
import type TablePaginate from "@/components/TablePaginate.vue";
import { useForm, useField } from 'vee-validate';
import * as yup from 'yup';

const tableRef = ref<ComponentPublicInstance<typeof TablePaginate> | null>(null);
const toast = useToast();
const store = useAuthStore();
const { auth } = storeToRefs(store);
const userId = auth.value.user.id;

const modal = ref(false);
const modalYape = ref(false);
const loadingData = ref(false);
const paginate = ref({});

interface Financial {
    id: string;
    name: string;
}

const financial: Ref<Financial[]> = ref([]);

interface Service {
    id: string;
    name: string;
}
const services: Ref<Service[]> = ref([]);

// PDF Form
const pdfSchema = yup.object({
    financialSelected: yup.string().required('El banco es obligatorio'),
    file: yup.mixed().required('El archivo es obligatorio'),
    password: yup.string().optional(),
});

const pdfForm = useForm({
    validationSchema: pdfSchema,
    initialValues: {
        financialSelected: '',
        file: null,
        password: '',
    }
});

const { value: financialSelected } = useField<string>('financialSelected', undefined, { form: pdfForm });
const { value: pdfFile } = useField<any>('file', undefined, { form: pdfForm });
const { value: pdfPassword } = useField<string>('password', undefined, { form: pdfForm });
const pdfErrors = pdfForm.errors;

// Yape Form
const yapeSchema = yup.object({
    file: yup.mixed().required('El archivo es obligatorio'),
});

const yapeForm = useForm({
    validationSchema: yapeSchema,
    initialValues: {
        file: null,
    }
});

const { value: yapeFile } = useField<any>('file', undefined, { form: yapeForm });
const yapeErrors = yapeForm.errors;

const myProvider = async (ctx = { per_page: 10, page: 1 }) => {
    const params = {
        per_page: ctx.per_page,
        page: ctx.page,
        user_id: userId
    }
    const { data } = await ImportRepository.index(params);
    paginate.value = data;
    return data;
};

const getBank = async () => {
    const { data } = await ImportRepository.getBank()
    financial.value = data
}

const getService = async () => {
    const { data } = await ImportRepository.getService()
    services.value = data
}

const openModal = () => {
    pdfForm.resetForm();
    modal.value = true;
}

const openModalYape = () => {
    yapeForm.resetForm();
    modalYape.value = true;
}

const handlePdfFileChange = (event: Event) => {
    const target = event.target as HTMLInputElement;
    const files = target.files;
    if (files && files.length > 0) {
        pdfFile.value = files[0];
    }
};

const handleYapeFileChange = (event: Event) => {
    const target = event.target as HTMLInputElement;
    const files = target.files;
    if (files && files.length > 0) {
        yapeFile.value = files[0];
    }
};

const fields = [
    {
        name: "Archivo",
        key: "file",
    },
    {
        name: "Nombre",
        key: "name",
    },
    {
        name: "Financiera",
        key: "financial_name",
    },
    {
        name: "Estado",
        key: "status",
    },
    {
        name: "Fecha de creación",
        key: "created_at",
    },

];

const onPdfSubmit = pdfForm.handleSubmit(async (values) => {
    const form = new FormData();
    if (values.file && (values.file as any) instanceof File) {
        form.append('file', values.file as any);
        form.append('user_id', String(userId));
        form.append('password', values.password || '');
        form.append('financial', values.financialSelected);

        try {
            await ImportRepository.store(form);
            toast.success("Importacion exitosa", { timeout: 2000 });
            modal.value = false;
            tableRef.value?.refresh();
        } catch (error) {
            toast.error("Error en la importacion");
        }
    }
});

const onYapeSubmit = yapeForm.handleSubmit(async (values) => {
    const form = new FormData();
    if (values.file && (values.file as any) instanceof File) {
        form.append('file', values.file as any);
        form.append('user_id', String(userId));
        try {
            await ImportRepository.storeYape(form);
            toast.success("Importacion exitosa", { timeout: 2000 });
            modalYape.value = false;
            tableRef.value?.refresh();
        } catch (error) {
            toast.error("Error en la importacion");
        }
    }
});

const downloadFile = async (id: number, name: string) => {
    const response = await ImportRepository.download(id);
    const url = window.URL.createObjectURL(new Blob([response.data]));
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', name);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
};

const iconExtension = (extension: string) => {
    switch (extension.toLocaleLowerCase()) {
        case 'pdf':
            return 'vi-file-type-pdf';
        case 'xls':
        case 'xlsx':
            return 'vi-file-type-excel2';
        case 'doc':
        case 'docx':
            return 'vi-file-type-doc';
        default:
            return 'file';
    }
};

onMounted(async () => {
    loadingData.value = true;
    try {
        await Promise.all([myProvider(), getBank(), getService()]);
    } finally {
        loadingData.value = false;
    }
});
</script>