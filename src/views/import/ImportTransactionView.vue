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
    <Modal v-if="modal" @close="modal = false" :title="'Importar PDF'" @ok="handleOk" :loading="loadingData">
        <template #body>

            <form class="mx-auto">
                <label class="block mb-2 text-sm font-medium text-gray-900  mt-5">Banco</label>
                <select class="form-input" v-model="financialSelected">
                    <option v-for="(item, index) in financial" :key="index" :value="item.id"> {{ item.name }}
                    </option>
                </select>

                <!-- <label class="block mb-2 text-sm font-medium text-gray-900  mt-5">Servicio</label>
                <select class="form-input">
                    <option v-for="(item, index) in services" :key="index"> {{ item.name }}
                    </option>
                </select> -->

                <label class="block mb-2 text-sm font-medium text-gray-900  mt-5">Archivo</label>

                <input @change="handleFileChange" type="file" class="form-input" />

                <label class="block mb-2 text-sm font-medium text-gray-900  mt-5">Contraseña</label>

                <input type="text" v-model="password" class="form-input" />

            </form>
        </template>
    </Modal>

    <Modal v-if="modalYape" @close="modalYape = false" :title="'Import Report Yape'" @ok="handleOkYape"
        :loading="loadingData">
        <template #body>

            <form class="mx-auto">

                <label class="block mb-2 text-sm font-medium text-gray-900  mt-5">Servicio</label>
                <select class="form-input">
                    <option v-for="(item, index) in services" :key="index"> {{ item.name }}
                    </option>
                </select>

                <label class="block mb-2 text-sm font-medium text-gray-900  mt-5">Archivo</label>

                <input @change="handleFileChange" type="file" class="form-input" />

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
const tableRef = ref<ComponentPublicInstance<typeof TablePaginate> | null>(null);

const toast = useToast();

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
const store = useAuthStore()
const { auth } = storeToRefs(store)
const userId = auth.value.user.id
const password = ref('')

const modal = ref(false);
const modalYape = ref(false);
const loadingData = ref(false);
const paginate = ref({});
const file = ref<File | null>(null);

const financialSelected = ref('');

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
    modal.value = true;
}

const openModalYape = () => {
    modalYape.value = true;
}

const handleFileChange = (event: Event) => {
    const target = event.target as HTMLInputElement;
    const files = target.files;

    if (files && files.length > 0) {
        file.value = files[0];
    }
};


const handleOk = async () => {
    const form = new FormData();

    if (file.value && file.value instanceof File) {
        form.append('file', file.value);

        form.append('user_id', String(userId));

        form.append('password', password.value);

        form.append('financial', financialSelected.value);

        await ImportRepository.store(form);

        toast.success("Importacion exitosa", {
            timeout: 2000
        });

        modal.value = false;
        if (tableRef.value) {
            (tableRef.value as ComponentPublicInstance<typeof TablePaginate> | null)?.refresh();
        }
    }
}

const handleOkYape = async () => {
    const form = new FormData();
    if (file.value && file.value instanceof File) {
        form.append('file', file.value);
        form.append('user_id', String(userId));
        await ImportRepository.storeYape(form);
        toast.success("Importacion exitosa", {
            timeout: 2000
        });
        modalYape.value = false;
        if (tableRef.value) {
            (tableRef.value as ComponentPublicInstance<typeof TablePaginate> | null)?.refresh();
        }
    }
}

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