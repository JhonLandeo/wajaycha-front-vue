/**
 * Cuanto del ingreso de la ventana ya tiene dueño.
 *
 * Vive acá y no adentro del componente porque es la única parte con decisiones:
 * el `.vue` solo pinta lo que esto devuelve. El gate de cobertura exige 100% en
 * `src/utils/**`, así que cada rama de abajo está cubierta por un test.
 *
 * Los porcentajes son `null`, nunca `0` ni `NaN`, cuando no hay ingreso contra
 * el cual medirlos. Es deliberado: un `0%` sería una afirmación falsa —el
 * usuario no asignó el 0% de lo que gana, es que no sabemos cuánto gana— y un
 * `NaN` es lo que llegó a producción el 2026-08-19 por dividir sin mirar el
 * dividendo. `null` obliga a la vista a decidir qué decir.
 */

export type AllocationState =
    /** No hay ingreso registrado en la ventana: no hay reparto que calcular. */
    | 'unknown-income'
    /** Lo asignado entra en el ingreso; queda plata sin comprometer. */
    | 'within-income'
    /** Lo asignado supera al ingreso: se presupuestó plata que no entra. */
    | 'over-income';

export interface Allocation {
    state: AllocationState;
    income: number;
    budgeted: number;
    /**
     * Lo que sobra sin asignar. Cuando `state` es `'over-income'` es el exceso
     * —siempre positivo— y la vista lo rotula al revés.
     */
    remainder: number;
    /** Porción del ingreso ya asignada, o `null` si no hay ingreso. */
    budgetedShare: number | null;
    /** Porción del ingreso todavía libre, o `null` si no hay ingreso. */
    remainderShare: number | null;
}

const round = (value: number, decimals = 2): number => {
    const factor = 10 ** decimals;
    return Math.round(value * factor) / factor;
};

export const describeAllocation = (income: number, budgeted: number): Allocation => {
    // `Number.isFinite` y no `!income`: un backend viejo que no manda el campo
    // deja `undefined`, y esa es exactamente la forma en que el NaN entró antes.
    const safeIncome = Number.isFinite(income) ? Math.max(income, 0) : 0;
    const safeBudgeted = Number.isFinite(budgeted) ? Math.max(budgeted, 0) : 0;

    if (safeIncome <= 0) {
        return {
            state: 'unknown-income',
            income: 0,
            budgeted: round(safeBudgeted),
            remainder: 0,
            budgetedShare: null,
            remainderShare: null
        };
    }

    const difference = round(safeIncome - safeBudgeted);
    const budgetedShare = round((safeBudgeted * 100) / safeIncome, 1);

    if (difference < 0) {
        return {
            state: 'over-income',
            income: round(safeIncome),
            budgeted: round(safeBudgeted),
            remainder: Math.abs(difference),
            budgetedShare,
            remainderShare: round(Math.abs(difference * 100) / safeIncome, 1)
        };
    }

    return {
        state: 'within-income',
        income: round(safeIncome),
        budgeted: round(safeBudgeted),
        remainder: difference,
        budgetedShare,
        remainderShare: round((difference * 100) / safeIncome, 1)
    };
};
