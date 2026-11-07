/**
 * Las dos preguntas que una banda de Pareto contesta, sacadas de los `.vue`.
 *
 * Viven acá porque son las unicas partes con decisiones, y el gate de cobertura
 * exige 100% en `src/utils/**`, asi que cada rama de abajo esta cubierta por un
 * test. Los componentes solo pintan.
 *
 * Antes los umbrales de color estaban escritos a mano dentro de `ParetoCard`.
 * Con la vista movil dibujando la misma banda en otra forma, esa copia se
 * volvia dos numeros que hay que acordarse de cambiar juntos.
 */

import type { IParetoCategory } from '@/interfaces/IPareto';

export type BandStatus =
    /** La banda no tiene presupuesto mensual: no hay contra que medir el gasto. */
    | 'unbudgeted'
    /** Consumo por debajo del 80%: el mes va como estaba planeado. */
    | 'on-track'
    /** Entre 80% y 100%: todavia no se paso, pero le queda poco margen. */
    | 'warning'
    /** Consumio todo el presupuesto de la banda o mas. */
    | 'over';

export interface BandHealth {
    status: BandStatus;
    /**
     * Lo que falta para llegar al presupuesto, o lo que ya se paso. SIEMPRE
     * positivo: el signo lo dice `status`, y un numero negativo en pantalla
     * obliga a leer dos veces para entender de que lado se esta.
     */
    difference: number;
    /**
     * Ancho de la barra, topado en 100. Pasarse ya se comunica con el color y
     * con el rotulo, y una barra que desborda su contenedor no dice cuanto
     * desbordo.
     */
    barWidth: number;
}

/** El 80% del corte de Pareto tambien es el umbral de alarma de una banda. */
export const WARNING_THRESHOLD = 80;

const round = (value: number, decimals = 2): number => {
    const factor = 10 ** decimals;
    return Math.round(value * factor) / factor;
};

export const describeBand = (spent: number, budget: number, percentageSpent: number): BandHealth => {
    // `Number.isFinite` y no `!value`: un backend viejo que no manda el campo
    // deja `undefined`, y esa es la forma exacta en que el `NaN%` de agosto de
    // 2026 llego a produccion.
    const safeSpent = Number.isFinite(spent) ? Math.max(spent, 0) : 0;
    const safeBudget = Number.isFinite(budget) ? Math.max(budget, 0) : 0;
    const safeShare = Number.isFinite(percentageSpent) ? Math.max(percentageSpent, 0) : 0;

    if (safeBudget <= 0) {
        return { status: 'unbudgeted', difference: round(safeSpent), barWidth: 0 };
    }

    const barWidth = Math.min(safeShare, 100);

    if (safeShare >= 100) {
        return { status: 'over', difference: round(safeSpent - safeBudget), barWidth };
    }

    return {
        status: safeShare >= WARNING_THRESHOLD ? 'warning' : 'on-track',
        difference: round(safeBudget - safeSpent),
        barWidth
    };
};

/**
 * Consumo de una categoria contra su presupuesto de la ventana, en porcentaje.
 *
 * El backend manda `percentage_spent` por banda, no por categoria: la division
 * se deriva aca para que la tarjeta y la fila de la banda no la repitan.
 */
export const usagePercentage = (spent: number, budget: number): number => {
    const safeSpent = Number.isFinite(spent) ? Math.max(spent, 0) : 0;
    const safeBudget = Number.isFinite(budget) ? Math.max(budget, 0) : 0;

    if (safeBudget <= 0) return 0;

    return round((safeSpent * 100) / safeBudget, 1);
};

export interface RankedCategory {
    category: IParetoCategory;
    /** Porcion del gasto de la banda que explica esta categoria. */
    share: number;
    /** Gasto acumulado hasta esta categoria inclusive, en porcentaje. */
    cumulative: number;
    /**
     * Cae dentro del corte: junto con las de arriba explica el grueso del
     * gasto de la banda. Es la pregunta que le da el nombre a la pantalla.
     */
    isVital: boolean;
}

/**
 * Las categorias de una banda ordenadas por lo que REALMENTE se gasto en
 * ellas, no por lo que se presupuesto ni por nombre.
 *
 * Una lista alfabetica de 59 categorias no contesta "donde se me fue la plata".
 * Esta si, y ademas marca donde cae el corte del 80/20 para que la respuesta se
 * lea sin sumar mentalmente.
 *
 * Con gasto total en cero devuelve el mismo orden de entrada y ningun vital: no
 * hay reparto que explicar, y marcar la primera fila como "vital" seria afirmar
 * algo sobre un mes en el que no se gasto nada.
 */
export const rankBySpend = (categories: IParetoCategory[], cutoff: number = WARNING_THRESHOLD): RankedCategory[] => {
    const spendOf = (category: IParetoCategory) => (Number.isFinite(category.spent) ? Math.max(category.spent, 0) : 0);
    const total = categories.reduce((sum, category) => sum + spendOf(category), 0);
    const sorted = [...categories].sort((a, b) => spendOf(b) - spendOf(a));

    if (total <= 0) {
        return sorted.map((category) => ({ category, share: 0, cumulative: 0, isVital: false }));
    }

    let running = 0;

    return sorted.map((category) => {
        const share = round((spendOf(category) * 100) / total, 1);
        // Se mira el acumulado ANTES de sumar esta fila, asi la categoria que
        // cruza el corte queda adentro. Mirarlo despues dejaria afuera
        // justamente a la que completa el 80%.
        const isVital = running < cutoff;
        running = round(running + share, 1);
        return { category, share, cumulative: running, isVital };
    });
};
