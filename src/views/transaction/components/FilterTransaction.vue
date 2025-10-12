<template>
    <div class="grid grid-cols-7 gap-5">

        <div>
            <VueDatePicker v-model="model.filterDate" month-picker />
        </div>
        <div>
            <select v-model="model.type" class="form-input">
                <option v-for="(option, index) in optionsType" :key="index" :value="option.id">{{ option.name }}
                </option>
            </select>
        </div>
        <div>
            <v-select :options="optionsSubcategory" label="name" v-model="model.subcategory"
                :reduce="(option: ISubcategory) => option.id" />

        </div>
        <div>
            <money3 class="form-input" v-model="model.amount" v-bind="config"></money3>
        </div>
        <div>
            <input type="text" v-model="model.search" class="form-input" placeholder="Busca por el nombre">
        </div>
        <div>
            <BaseSwitch v-model="model.recurring" label="Los más frecuentes" />

        </div>
        <div>
            <BaseSwitch v-model="model.weekend" label="Fines de semana" />
            <BaseSwitch v-model="model.workday" label="Días laborables" />
        </div>

    </div>
</template>
<script setup lang="ts">
import  BaseSwitch from '@/components/BaseSwitch.vue';
import { defineComponent, ref } from 'vue';
import { Money3Component } from 'v-money3';
import SubCategoryRepository from "@/repositories/SubCategoryRepository";
defineComponent([Money3Component])

interface ISubcategory {
    id: number;
    name: string;
}

const model = defineModel<{
    filterDate: {
        year: number;
        month: number;
    },
    type: number | null,
    amount: number | null | string,
    search: string | null,
    subcategory: number | null | string
    recurring: boolean,
    weekend: boolean,
    workday: boolean
}>({
    default: () => ({
        filterDate: {
            year: new Date().getFullYear(),
            month: new Date().getMonth(),
        },
        type: null,
        amount: null,
        search: null,
        subcategory: null,
        recurring: false,
        weekend: false,
        workday: false
    }),
});


const config = ref({
    masked: false,
    prefix: '',
    suffix: '',
    thousands: ',',
    decimal: '.',
    precision: 2,
    disableNegative: false,
    disabled: false,
    min: null,
    max: null,
    allowBlank: false,
    minimumNumberOfCharacters: 0,
    shouldRound: true,
    focusOnRight: false,
})

const optionsType = [
    {
        id: null,
        name: "Todos los tipos"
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

const optionsSubcategory = ref([{
    id: null,
    name: 'Todas categorias'
}, {
    id: 'without_sub_category',
    name: 'Sin Subcategorias '
}])

const getSubCategory = async (ctx = { per_page: 50, page: 1 }) => {
    const params = {
        per_page: ctx.per_page,
        page: ctx.page
    }
    const { data } = await SubCategoryRepository.index(params);
    optionsSubcategory.value.push(...data.data);
};

getSubCategory()
</script>