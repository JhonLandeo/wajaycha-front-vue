<!--
    El denominador que a Pareto le faltaba.

    El badge "Configurado: X%" de cada tarjeta mide una banda contra la SUMA DE
    LOS PRESUPUESTOS del usuario, no contra lo que gana. Las tres bandas suman
    100% siempre, asi que la pantalla se ve sana aunque la mayor parte del
    ingreso este fuera del mapa. Esta franja responde la otra pregunta —cuanto de
    lo que entra ya tiene dueño— y por eso vive arriba de las tarjetas y no
    adentro de ninguna: describe el reporte entero.

    Toda la decision esta en `describeAllocation`. Acá solo se pinta.
-->
<template>
    <div
        class="bg-white dark:bg-gray-800 rounded-xl shadow-sm p-5 mb-6 border border-gray-100 dark:border-gray-700">
        <div class="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-2 mb-4">
            <div>
                <p class="text-xs text-gray-500 dark:text-gray-400 uppercase tracking-wider font-semibold mb-1">
                    Ingresos del periodo
                </p>
                <p v-if="allocation.state === 'unknown-income'"
                    class="text-lg font-bold text-gray-400 dark:text-gray-500">
                    Sin ingresos registrados
                </p>
                <p v-else class="text-2xl font-bold text-gray-900 dark:text-gray-100">
                    {{ formatCurrency(allocation.income) }}
                </p>
            </div>

            <div class="text-right">
                <p class="text-xs text-gray-500 dark:text-gray-400 uppercase tracking-wider font-semibold mb-1">
                    Asignado a categorias
                </p>
                <p class="text-lg font-bold text-gray-900 dark:text-gray-100">
                    {{ formatCurrency(allocation.budgeted) }}
                    <span v-if="allocation.budgetedShare !== null" class="text-sm font-semibold text-gray-400">
                        · {{ allocation.budgetedShare }}%
                    </span>
                </p>
            </div>

            <div class="text-right" v-if="allocation.state !== 'unknown-income'">
                <p class="text-xs uppercase tracking-wider font-semibold mb-1"
                    :class="isOver ? 'text-red-500' : 'text-gray-500 dark:text-gray-400'">
                    {{ isOver ? 'Presupuestaste de mas' : 'Sin asignar' }}
                </p>
                <p class="text-lg font-bold" :class="isOver ? 'text-red-600' : 'text-primary'">
                    {{ formatCurrency(allocation.remainder) }}
                    <span v-if="allocation.remainderShare !== null" class="text-sm font-semibold text-gray-400">
                        · {{ allocation.remainderShare }}%
                    </span>
                </p>
            </div>
        </div>

        <!--
            La barra solo se dibuja cuando hay ingreso. Sin denominador no hay
            proporcion que mostrar, y una barra vacia se lee como "no asignaste
            nada" en vez de "no sabemos cuanto entra".
        -->
        <div v-if="allocation.state !== 'unknown-income'"
            class="w-full bg-gray-200 dark:bg-gray-700/80 rounded-full h-2.5 overflow-hidden shadow-inner"
            role="progressbar" :aria-valuenow="allocation.budgetedShare ?? 0" aria-valuemin="0" aria-valuemax="100"
            :aria-label="`Porcentaje del ingreso ya asignado a categorias`">
            <div class="h-full transition-all duration-700 ease-out"
                :class="isOver ? 'bg-red-500' : 'bg-primary'"
                :style="{ width: `${barWidth}%` }"></div>
        </div>

        <p v-else class="text-xs text-gray-400 dark:text-gray-500">
            Importa o registra un ingreso en este periodo para ver que porcion de tu
            plata ya tiene destino.
        </p>
    </div>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import { formatCurrency } from '@/utils/formatters';
import { describeAllocation } from '@/utils/paretoAllocation';

const props = defineProps<{
    income: number;
    budgeted: number;
}>();

const allocation = computed(() => describeAllocation(props.income, props.budgeted));

const isOver = computed(() => allocation.value.state === 'over-income');

// Topada en 100: pasarse del ingreso ya se comunica con el color y con el
// rotulo, y una barra que desborda su contenedor no dice cuanto se desbordo.
const barWidth = computed(() => Math.min(allocation.value.budgetedShare ?? 0, 100));
</script>
