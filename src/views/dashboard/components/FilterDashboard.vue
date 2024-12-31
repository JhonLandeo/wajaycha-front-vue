<template>

    <select v-model="model.year"
        class="bg-gray-50 border border-gray-300 text-gray-900 text-sm rounded-lg focus:ring-blue-500 focus:border-blue-500 block w-full p-2.5 dark:bg-gray-700 dark:border-gray-600 dark:placeholder-gray-400 dark:text-white dark:focus:ring-blue-500 dark:focus:border-blue-500">
        <option v-for="option in optionsYears" :key="option.id" :value="option.id">{{ option.name }}
        </option>
    </select>

    <select v-model="model.month"
        class="bg-gray-50 border border-gray-300 text-gray-900 text-sm rounded-lg focus:ring-blue-500 focus:border-blue-500 block w-full p-2.5 dark:bg-gray-700 dark:border-gray-600 dark:placeholder-gray-400 dark:text-white dark:focus:ring-blue-500 dark:focus:border-blue-500">
        <option v-for="option in optionsMonth" :key="option.id" :value="option.id">{{ option.name }}
        </option>
    </select>

</template>

<script lang="ts" setup>
import { ref, type Ref } from 'vue';
import type { IOptionsMonths, IOptionsYears } from '@/views/dashboard/interfaces/IOptionsFilter';

// Utiliza defineModel para manejar el modelo de datos
const model = defineModel<{
    year: number;
    month: number;
}>({
    default: () => ({
        year: new Date().getFullYear(),
        month: new Date().getMonth(),
    }),
});


// Maneja el modelo de datos localmente


// Opciones para años
const optionsYears: Ref<IOptionsYears[]> = ref([]);
const currentYear = new Date().getFullYear();

const generateOptionsYears = () => {
    const years: IOptionsYears[] = [];
    for (let i = currentYear; i >= 2021; i--) {
        years.push({
            id: i,
            name: i
        });
    }
    optionsYears.value = years;
};

generateOptionsYears();

// Opciones para meses
const optionsMonth: Ref<IOptionsMonths[]> = ref([]);

const generateOptionsMonths = () => {
    const months = [
        'Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio',
        'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'
    ];

    const transformedMonths = months.map((item, index) => {
        return {
            id: index,
            name: item
        };
    });

    optionsMonth.value = transformedMonths;
};

generateOptionsMonths();

// Observa cambios en localFilter y sincroniza con el modelo

</script>