<template>
    <div class="container p-5">
        <div>
            <button class="rounded border border-blue-500 px-5 py-1 mb-5 hover:bg-blue-500 hover:text-white"
                @click="openModal()">
                Import
            </button>
        </div>
        <div>
            <Table :fields="fields" :paginate="paginate" @change-paginate="myProvider">

            </Table>

        </div>
    </div>
    <Modal v-if="modal" @close="modal = false" :title="'Import PDF'" @ok="handleOk">
        <template #body>

            <form class="mx-auto">
                <label for="email-address-icon"
                    class="block mb-2 text-sm font-medium text-gray-900 dark:text-white">File</label>

                <input @change="handleFileChange" type="file"
                    class="bg-gray-50 border border-gray-300 text-gray-900 text-sm rounded-lg focus:ring-blue-500 focus:border-blue-500 block w-full p-2.5 dark:bg-gray-700 dark:border-gray-600 dark:placeholder-gray-400 dark:text-white dark:focus:ring-blue-500 dark:focus:border-blue-500" />

            </form>
        </template>
    </Modal>
</template>
<script lang="ts" setup>
import Table from "@/components/TablePaginate.vue";
import { onMounted, ref } from "vue";
import ImportRepository from "@/repositories/ImportRepository";
import Modal from "@/components/ModalDialog.vue";
import { useAuthStore } from "@/stores/auth";
import { storeToRefs } from "pinia";
import { useToast } from "vue-toastification";
const toast = useToast();

const fields = [
    {
        name: "ID",
        key: "id",
    },
    {
        name: "Name",
        key: "name",
    },
    {
        name: "Created at",
        key: "created_at",
    },
  
];
const store = useAuthStore()
const { auth } = storeToRefs(store)
const userId = auth.value.user.id

const modal = ref(false);
const paginate = ref({});
const file = ref<File | null>(null);

const myProvider = async (ctx = { per_page: 10, page: 1 }) => {
    const params = {
        per_page: ctx.per_page,
        page: ctx.page
    }
    const { data } = await ImportRepository.index(params);
    paginate.value = data;
};

const openModal = () => {
    modal.value = true;
}

const handleFileChange = (event) => {
    const files = event.target.files;
    if (files && files.length > 0) {
        file.value = files[0];
    }
};

const handleOk = async () => {
    const form = new FormData()
    if (file.value && file.value instanceof File) {
        form.append('file', file.value);
        form.append('user_id', userId)
        await ImportRepository.store(form)
        toast.success("Category created", {
            timeout: 2000
        });
        modal.value = false;
        myProvider()
    }
}



onMounted(() => {
    myProvider();
});
</script>