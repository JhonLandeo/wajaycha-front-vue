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
        class="card p-5 mb-6">
        <!--
            Grilla de dos columnas en telefono, fila en escritorio.

            Antes eran tres bloques con `flex-wrap` y dos de ellos alineados a
            la derecha: al envolver en 360 px, el rotulo y su cifra quedaban
            pegados al borde opuesto del bloque de arriba y dejaban de leerse
            como pares. El ingreso ocupa las dos columnas porque es el
            denominador de las otras dos, no un dato mas al lado.
        -->
        <div class="mb-4 grid grid-cols-2 gap-x-6 gap-y-4 sm:flex sm:flex-wrap sm:items-baseline sm:justify-between">
            <div class="col-span-2 sm:col-span-1">
                <p class="text-xs text-gray-500 dark:text-neutral-400 uppercase tracking-wider font-semibold mb-1">
                    Ingresos del periodo
                </p>
                <p v-if="allocation.state === 'unknown-income'"
                    class="text-lg font-bold text-gray-400 dark:text-neutral-500">
                    Sin ingresos registrados
                </p>
                <p v-else class="text-2xl font-bold text-gray-900 dark:text-neutral-100">
                    {{ formatCurrency(allocation.income) }}
                </p>
            </div>

            <div class="sm:text-right">
                <p class="text-xs text-gray-500 dark:text-neutral-400 uppercase tracking-wider font-semibold mb-1">
                    Asignado a categorias
                </p>
                <p class="text-lg font-bold text-gray-900 dark:text-neutral-100">
                    {{ formatCurrency(allocation.budgeted) }}
                    <!--
                        En telefono el porcentaje baja a su propia linea y el punto
                        medio desaparece: con `inline` el monto se quedaba con el "·"
                        colgando al final y el numero se iba solo abajo.
                    -->
                    <span v-if="allocation.budgetedShare !== null"
                        class="block text-sm font-semibold text-gray-400 sm:inline">
                        <span class="hidden sm:inline" aria-hidden="true">·</span>
                        {{ allocation.budgetedShare }}%
                    </span>
                </p>
            </div>

            <div class="sm:text-right" v-if="allocation.state !== 'unknown-income'">
                <p class="text-xs uppercase tracking-wider font-semibold mb-1"
                    :class="isOver ? 'text-red-500' : 'text-gray-500 dark:text-neutral-400'">
                    {{ isOver ? 'Presupuestaste de mas' : 'Sin asignar' }}
                </p>
                <p class="text-lg font-bold" :class="isOver ? 'text-red-600' : 'text-primary'">
                    {{ formatCurrency(allocation.remainder) }}
                    <!--
                        En telefono el porcentaje baja a su propia linea y el punto
                        medio desaparece: con `inline` el monto se quedaba con el "·"
                        colgando al final y el numero se iba solo abajo.
                    -->
                    <span v-if="allocation.remainderShare !== null"
                        class="block text-sm font-semibold text-gray-400 sm:inline">
                        <span class="hidden sm:inline" aria-hidden="true">·</span>
                        {{ allocation.remainderShare }}%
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
            class="w-full bg-gray-200 dark:bg-neutral-700/80 rounded-full h-2.5 overflow-hidden shadow-inner"
            role="progressbar" :aria-valuenow="allocation.budgetedShare ?? 0" aria-valuemin="0" aria-valuemax="100"
            :aria-label="`Porcentaje del ingreso ya asignado a categorias`">
            <div class="h-full transition-all duration-700 ease-out"
                :class="isOver ? 'bg-red-500' : 'bg-primary'"
                :style="{ width: `${barWidth}%` }"></div>
        </div>

        <p v-else class="text-xs text-gray-400 dark:text-neutral-500">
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
