import { describe, expect, it } from 'vitest';
import { describeAllocation } from '@/utils/paretoAllocation';

describe('describeAllocation', () => {
    it('reparte el ingreso entre lo asignado y lo que queda libre', () => {
        // Los numeros reales de un usuario el 2026-06: el 59% de lo que entro no
        // estaba en ninguna banda y ninguna pantalla lo decia.
        const allocation = describeAllocation(4232.62, 1724.8);

        expect(allocation.state).toBe('within-income');
        expect(allocation.remainder).toBe(2507.82);
        expect(allocation.budgetedShare).toBe(40.8);
        expect(allocation.remainderShare).toBe(59.2);
    });

    it('marca el exceso cuando se presupuesto mas de lo que entra', () => {
        const allocation = describeAllocation(1000, 1250);

        expect(allocation.state).toBe('over-income');
        // Positivo: es un exceso, y la vista lo rotula al reves.
        expect(allocation.remainder).toBe(250);
        expect(allocation.budgetedShare).toBe(125);
        expect(allocation.remainderShare).toBe(25);
    });

    it('trata el empate exacto como dentro del ingreso', () => {
        const allocation = describeAllocation(1000, 1000);

        expect(allocation.state).toBe('within-income');
        expect(allocation.remainder).toBe(0);
        expect(allocation.remainderShare).toBe(0);
    });

    it('no expresa porcentajes cuando no hay ingreso en la ventana', () => {
        const allocation = describeAllocation(0, 1724.8);

        expect(allocation.state).toBe('unknown-income');
        // Ni 0 ni NaN: no sabemos cuanto entra, asi que no hay porcion que afirmar.
        expect(allocation.budgetedShare).toBeNull();
        expect(allocation.remainderShare).toBeNull();
        expect(allocation.budgeted).toBe(1724.8);
    });

    it('sobrevive a un backend que no manda los campos', () => {
        // Exactamente la forma del incidente del 2026-08-19: frontend nuevo
        // leyendo un payload viejo. Tiene que degradar, no escupir NaN.
        const allocation = describeAllocation(
            undefined as unknown as number,
            undefined as unknown as number
        );

        expect(allocation.state).toBe('unknown-income');
        expect(allocation.income).toBe(0);
        expect(allocation.budgeted).toBe(0);
        expect(allocation.budgetedShare).toBeNull();
    });

    it('ignora un ingreso negativo en vez de invertir el reparto', () => {
        const allocation = describeAllocation(-500, 200);

        expect(allocation.state).toBe('unknown-income');
        expect(allocation.income).toBe(0);
    });

    it('ignora un asignado negativo', () => {
        const allocation = describeAllocation(1000, -200);

        expect(allocation.state).toBe('within-income');
        expect(allocation.budgeted).toBe(0);
        expect(allocation.remainder).toBe(1000);
        expect(allocation.budgetedShare).toBe(0);
    });
});
