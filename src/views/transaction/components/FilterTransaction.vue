<template>
    <div class="grid grid-cols-8 gap-5">

        <div>
            <VueDatePicker v-model="model.filterDate" month-picker />
        </div>
        <div>
            <select v-model="model.type"
                class="bg-gray-50 border border-gray-300 text-gray-900 text-sm rounded-lg focus:ring-blue-500 focus:border-blue-500 block w-full p-2.5 dark:bg-gray-700 dark:border-gray-600 dark:placeholder-gray-400 dark:text-white dark:focus:ring-blue-500 dark:focus:border-blue-500">
                <option v-for="option in optionsType" :key="option.id" :value="option.id">{{ option.name }}
                </option>
            </select>
        </div>
    </div>
</template>
<script setup lang="ts">


const model = defineModel<{
    filterDate: {
        year: number;
        month: number;
    },
    type: number | null

}>({
    default: () => ({
        filterDate: {
            year: new Date().getFullYear(),
            month: new Date().getMonth(),
        },
        type: null

    }),
});

const optionsType = [
    {
        id: null,
        name: "Todos"
    },
    {
        id: 'expense',
        name: "Gasto"
    },
    {
        id: 'income',
        name: "Ingreso"
    }
]
</script>