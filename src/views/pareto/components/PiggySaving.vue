<script setup lang="ts">
import { computed } from "vue";

interface Props {
    totalIncome: number;
    totalSavings: number;
    savingsGoalPercentage: number;
}

const props = defineProps<Props>();

// Cálculo de la meta en monto basado en el porcentaje propuesto
const savingsGoalAmount = computed(() => (props.totalIncome * props.savingsGoalPercentage) / 100);

// Cálculo del porcentaje de cumplimiento de la meta de ahorro
const goalCompletionPercentage = computed(() => {
    if (savingsGoalAmount.value === 0) return 0;
    return Math.min(100, (props.totalSavings / savingsGoalAmount.value) * 100);
});

const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('es-PE', { style: 'currency', currency: 'PEN' }).format(value);
};
</script>

<template>
    <div class="bg-white rounded-xl shadow-sm p-6 border border-gray-100 mb-6">
        <div class="flex flex-col md:flex-row items-center gap-8">
            <!-- Alcancía SVG Dinámica -->
            <div class="relative w-48 h-48 flex-shrink-0">
                <svg viewBox="0 0 513.164 513.164" class="w-full h-full drop-shadow-md">
                    <!-- Cuerpo de la alcancía (Fondo) -->
                    <path d="M478.255,250.182c-6.982,0-12.8-3.491-16.291-10.473c-9.309-18.618-20.945-36.073-37.236-52.364l17.455-61.673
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
            v-46.545C513.164,265.309,498.036,250.182,478.255,250.182z" fill="#fce7f3" />

                    <!-- Llenado dinámico (Máscara de progreso) -->
                    <defs>
                        <clipPath id="piggyClip">
                            <rect x="0" :y="513.164 * (1 - goalCompletionPercentage / 100)" width="513.164"
                                height="513.164" />
                        </clipPath>
                    </defs>

                    <path d="M478.255,250.182c-6.982,0-12.8-3.491-16.291-10.473c-9.309-18.618-20.945-36.073-37.236-52.364l17.455-61.673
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
            v-46.545C513.164,265.309,498.036,250.182,478.255,250.182z" fill="#ec4899" clip-path="url(#piggyClip)" />

                    <!-- Ojo y detalles -->
                    <circle cx="373.527" cy="261.818" r="10" fill="#1f2937" />
                    <path d="M326.982,192H187.345c-6.982,0-11.636,4.655-11.636,11.636s4.655,11.636,11.636,11.636h139.636
            c6.982,0,11.636-4.655,11.636-11.636S333.964,192,326.982,192z" fill="#d1d5db" />
                </svg>
                <div class="absolute inset-0 flex items-center justify-center">
                    <span class="text-2xl font-bold text-gray-800 bg-white/50 px-2 py-1 rounded-lg backdrop-blur-sm">
                        {{ goalCompletionPercentage.toFixed(0) }}%
                    </span>
                </div>
            </div>

            <!-- Información Detallada -->
            <div class="flex-grow w-full">
                <div class="flex items-center justify-between mb-2">
                    <h2 class="text-xl font-semibold text-gray-800">Mi Ahorro Mensual</h2>
                    <span class="px-3 py-1 bg-pink-100 text-pink-700 rounded-full text-sm font-medium">Meta: {{
                        savingsGoalPercentage }}%</span>
                </div>

                <div class="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
                    <div class="bg-gray-50 p-4 rounded-lg">
                        <p class="text-sm text-gray-500 mb-1">Total Ahorrado</p>
                        <p class="text-2xl font-bold text-pink-600">{{ formatCurrency(totalSavings) }}</p>
                    </div>
                    <div class="bg-gray-50 p-4 rounded-lg">
                        <p class="text-sm text-gray-500 mb-1">Meta Propuesta</p>
                        <p class="text-2xl font-bold text-gray-800">{{ formatCurrency(savingsGoalAmount) }}</p>
                    </div>
                </div>

                <div class="space-y-2">
                    <div class="flex justify-between text-sm font-medium">
                        <span>Progreso de la Meta</span>
                        <span>{{ goalCompletionPercentage.toFixed(1) }}%</span>
                    </div>
                    <div class="h-4 bg-gray-100 rounded-full overflow-hidden">
                        <div class="h-full bg-gradient-to-r from-pink-400 to-pink-600 transition-all duration-1000 ease-out"
                            :style="{ width: `${goalCompletionPercentage}%` }"></div>
                    </div>
                    <p class="text-xs text-gray-500 italic mt-2">
                        * Basado en un {{ savingsGoalPercentage }}% de tus ingresos totales: {{
                        formatCurrency(totalIncome) }}
                    </p>
                </div>
            </div>
        </div>
    </div>
</template>
