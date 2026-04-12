<script setup lang="ts">
import { ref, computed } from "vue";
import { useForm, useField } from 'vee-validate';
import * as yup from 'yup';

// Meta de ahorro
const SAVINGS_GOAL = 1000;

// Estados reactivos
const savings = ref(0);

const schema = yup.object({
    amount: yup.number()
        .required('El monto es obligatorio')
        .positive('El monto debe ser positivo')
        .typeError('Monto inválido'),
});

const { handleSubmit, errors, resetField } = useForm({
    validationSchema: schema,
    initialValues: {
        amount: undefined,
    }
});

const { value: amount } = useField<number | undefined>('amount');

// Cálculo del porcentaje ahorrado
const percentageSaved = computed(() => (savings.value / SAVINGS_GOAL) * 100);

// Manejo de la adición de dinero
const handleAddMoney = handleSubmit((values) => {
    const amountToAdd = values.amount;
    if (amountToAdd) {
        savings.value = Math.min(SAVINGS_GOAL, savings.value + amountToAdd);
        resetField('amount');
    }
});
</script>

<template>
    <div class="flex items-center justify-center min-h-screen bg-gradient-to-r from-pink-100 to-purple-100 p-4">
        <div class="card w-full max-w-3xl">
            <header class="card-header">
                <h1 class="text-3xl font-bold text-center text-purple-700">My Cute Piggy Bank</h1>
            </header>
            <div class="card-content flex flex-col items-center">
                <!-- Alcancía SVG -->
                <div class="relative w-3/4 h-[40vh] mb-8">
                    <svg fill="#000000" height="400px" width="400px" version="1.1" id="Layer_1"
                        xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink"
                        viewBox="0 0 513.164 513.164" xml:space="preserve">
                        <g>
                            <g>
                                <circle cx="373.527" cy="261.818" r="23.273" />
                            </g>
                        </g>
                        <g>
                            <g>
                                <path d="M326.982,192H187.345c-6.982,0-11.636,4.655-11.636,11.636s4.655,11.636,11.636,11.636h139.636
			c6.982,0,11.636-4.655,11.636-11.636S333.964,192,326.982,192z" />
                            </g>
                        </g>
                        <g>
                            <g>
                                <path
                                    d="M478.255,250.182c-6.982,0-12.8-3.491-16.291-10.473c-9.309-18.618-20.945-36.073-37.236-52.364l17.455-61.673
			c1.164-3.491,0-6.982-2.327-10.473c-2.327-2.327-5.818-4.655-9.309-4.655c-31.418-1.164-57.018,9.309-76.8,31.418
			c-9.309-3.491-19.782-6.982-30.255-10.473c8.145-12.8,12.8-27.927,12.8-44.218c0-45.382-36.073-81.455-81.455-81.455
			c-45.382,0-81.455,36.073-81.455,81.455c0,45.382,36.073,81.455,81.455,81.455c19.782,0,37.236-6.982,51.2-18.618
			c15.127,3.491,33.745,10.473,45.382,16.291c4.655,2.327,10.473,1.164,13.964-3.491c12.8-16.291,27.927-25.6,47.709-27.927
			l-15.127,53.527c-1.164,4.655,0,9.309,3.491,11.636c16.291,15.127,29.091,31.418,37.236,50.036
			c6.982,15.127,20.945,23.273,37.236,23.273c6.982,0,11.636,4.655,11.636,11.636v46.545c0,6.982-4.655,11.636-11.636,11.636
			h-19.782c-3.491,0-5.818,1.164-8.145,3.491c-5.818,6.982-10.473,11.636-16.291,16.291c-5.818,5.818-12.8,11.636-22.109,23.273
			c-17.455,19.782-26.764,45.382-26.764,73.309v11.636c0,6.982-4.655,11.636-11.636,11.636h-23.273
			c-6.982,0-11.636-4.655-11.636-11.636v-22.109c0-6.982-4.655-11.636-11.636-11.636c-6.982,0-11.636,4.655-11.636,11.636v22.109
			c0,19.782,15.127,34.909,34.909,34.909H371.2c19.782,0,34.909-15.127,34.909-34.909v-11.636c0-22.109,6.982-43.055,20.945-58.182
			c9.309-10.473,15.127-16.291,20.945-22.109c4.655-3.491,8.145-8.145,12.8-12.8h17.455c19.782,0,34.909-15.127,34.909-34.909
			v-46.545C513.164,265.309,498.036,250.182,478.255,250.182z M257.164,145.455c-32.582,0-58.182-25.6-58.182-58.182
			c0-32.582,25.6-58.182,58.182-58.182c32.582,0,58.182,25.6,58.182,58.182C315.345,119.855,289.745,145.455,257.164,145.455z" />
                            </g>
                        </g>
                        <g>
                            <g>
                                <path d="M283.927,446.836c-34.909,3.491-72.145,0-104.727-11.636c-3.491-1.164-6.982-1.164-10.473,1.164
			c-2.327,2.327-4.655,5.818-4.655,9.309v25.6c0,6.982-4.655,11.636-11.636,11.636h-23.273c-6.982,0-11.636-4.655-11.636-11.636
			v-26.764c0-24.436-8.145-48.873-24.436-68.655c-3.491-3.491-6.982-8.145-10.473-11.636c-9.309-10.473-15.127-18.618-19.782-27.927
			c-2.327-8.145-3.491-16.291-3.491-27.927c0-61.673,41.891-117.527,109.382-145.455c5.818-2.327,9.309-9.309,5.818-15.127
			c-2.327-5.818-9.309-9.309-15.127-5.818C88.436,171.055,43.055,229.236,36.073,294.4c-6.982-3.491-12.8-11.636-12.8-20.945
			c0-6.982-4.655-11.636-11.636-11.636S0,266.473,0,273.455c0,22.109,15.127,39.564,34.909,45.382
			c1.164,9.309,2.327,18.618,5.818,25.6c4.655,12.8,12.8,22.109,23.273,34.909c3.491,3.491,6.982,8.145,10.473,12.8
			c11.636,15.127,18.618,34.909,18.618,53.527v26.764c0,19.782,15.127,34.909,34.909,34.909h23.273
			c19.782,0,34.909-15.127,34.909-34.909v-9.309c31.418,9.309,66.327,11.636,100.073,8.145c5.818-1.164,10.473-6.982,10.473-12.8
			C296.727,450.327,290.909,445.673,283.927,446.836z" />
                            </g>
                        </g>
                        <g>
                            <g>
                                <path d="M268.8,98.909V64c0-6.982-4.655-11.636-11.636-11.636h-11.636c-6.982,0-11.636,4.655-11.636,11.636
			s4.655,11.636,11.636,11.636v23.273c-6.982,0-11.636,4.655-11.636,11.636s4.655,11.636,11.636,11.636H268.8
			c6.982,0,11.636-4.655,11.636-11.636S275.782,98.909,268.8,98.909z" />
                            </g>
                        </g>
                    </svg>
                    <div
                        class="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 text-4xl font-bold text-white text-center drop-shadow-lg">
                        {{ percentageSaved.toFixed(0) }}%
                    </div>
                </div>

                <!-- Barra de progreso -->
                <div class="w-full max-w-md space-y-4">
                    <div class="flex justify-between items-center">
                        <span class="text-lg font-semibold text-purple-700">Progress:</span>
                        <span class="text-lg font-semibold text-purple-700">${{ savings.toFixed(2) }} / ${{ SAVINGS_GOAL
                        }}</span>
                    </div>
                    <div class="h-3 bg-gray-200 rounded-full">
                        <div class="h-3 bg-purple-600 rounded-full" :style="{ width: `${percentageSaved}%` }"></div>
                    </div>

                    <!-- Campo de entrada y botón -->
                    <div class="flex flex-col space-y-2">
                        <div class="flex gap-2">
                            <input type="number" placeholder="Enter amount" v-model="amount"
                                class="flex-grow text-lg p-2 border border-gray-300 rounded"
                                :class="{ 'border-red-500': errors.amount }" />
                            <button @click="handleAddMoney"
                                class="bg-purple-600 hover:bg-purple-700 text-white px-4 py-2 rounded flex items-center">
                                <span class="mr-2">+</span> Add
                            </button>
                        </div>
                        <span class="text-xs text-red-500" v-if="errors.amount">{{ errors.amount }}</span>
                    </div>

                    <div class="text-center">
                        <p class="text-sm text-gray-600">Feed your piggy bank and watch it grow!</p>
                        <p class="text-sm text-gray-600">Your goal: Save ${{ SAVINGS_GOAL }}</p>
                    </div>
                </div>
            </div>
        </div>
    </div>
</template>

<style scoped>
.card {
    background: white;
    border-radius: 0.5rem;
    box-shadow: 0 4px 6px rgba(0, 0, 0, 0.1);
    overflow: hidden;
    padding: 1rem;
}

.card-header {
    padding-bottom: 1rem;
    border-bottom: 1px solid #e5e7eb;
}

.card-content {
    padding: 1rem;
}
</style>
