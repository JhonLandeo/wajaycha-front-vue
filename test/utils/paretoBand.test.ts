import { describe, expect, it } from 'vitest';
import { describeBand, rankBySpend, usagePercentage, WARNING_THRESHOLD } from '@/utils/paretoBand';
import type { IParetoCategory } from '@/interfaces/IPareto';

const category = (name: string, spent: number, overrides: Partial<IParetoCategory> = {}): IParetoCategory => ({
    id: name.length,
    name,
    monthly_budget: 100,
    budget_period: 'monthly',
    budget_in_window: 100,
    spent,
    type: 'expense',
    ...overrides
});

describe('usagePercentage', () => {
    it('calcula el consumo contra el presupuesto de la ventana', () => {
        expect(usagePercentage(850, 1000)).toBe(85);
    });

    it('redondea a un decimal', () => {
        expect(usagePercentage(340, 1200)).toBe(28.3);
    });

    it('devuelve cero cuando no hay presupuesto', () => {
        expect(usagePercentage(500, 0)).toBe(0);
    });

    it('ignora valores no finitos', () => {
        expect(usagePercentage(Number.NaN, 1000)).toBe(0);
        expect(usagePercentage(500, Number.NaN)).toBe(0);
    });
});

describe('describeBand', () => {
    it('dice cuanto margen queda cuando el mes va como estaba planeado', () => {
        const band = describeBand(1500, 2000, 75);

        expect(band.status).toBe('on-track');
        expect(band.difference).toBe(500);
        expect(band.barWidth).toBe(75);
    });

    it('avisa a partir del 80% aunque todavia no se haya pasado', () => {
        const band = describeBand(1700, 2000, WARNING_THRESHOLD);

        expect(band.status).toBe('warning');
        expect(band.difference).toBe(300);
    });

    it('marca el exceso y lo devuelve positivo', () => {
        const band = describeBand(950, 800, 118);

        expect(band.status).toBe('over');
        expect(band.difference).toBe(150);
    });

    it('trata el empate exacto como pasado, no como al limite', () => {
        // Gastar el presupuesto entero ya no deja margen: llamarlo "warning"
        // sugeriria que todavia queda algo.
        const band = describeBand(2000, 2000, 100);

        expect(band.status).toBe('over');
        expect(band.difference).toBe(0);
    });

    it('topa la barra en 100 aunque el consumo lo supere', () => {
        expect(describeBand(4000, 2000, 200).barWidth).toBe(100);
    });

    it('no inventa un estado cuando la banda no tiene presupuesto', () => {
        const band = describeBand(300, 0, 0);

        expect(band.status).toBe('unbudgeted');
        expect(band.barWidth).toBe(0);
        // Lo gastado se sigue reportando: es un hecho, aunque no haya plan.
        expect(band.difference).toBe(300);
    });

    it('sobrevive a un backend que no manda las cifras', () => {
        const band = describeBand(Number.NaN, Number.NaN, Number.NaN);

        expect(band.status).toBe('unbudgeted');
        expect(band.difference).toBe(0);
    });

    it('trata un negativo como cero en vez de propagarlo a la vista', () => {
        const band = describeBand(-50, 2000, -10);

        expect(band.status).toBe('on-track');
        expect(band.difference).toBe(2000);
        expect(band.barWidth).toBe(0);
    });
});

describe('rankBySpend', () => {
    it('ordena por gasto real y marca el corte del 80%', () => {
        const ranked = rankBySpend([
            category('Delivery', 100),
            category('Supermercado', 700),
            category('Farmacia', 200)
        ]);

        expect(ranked.map((row) => row.category.name)).toEqual(['Supermercado', 'Farmacia', 'Delivery']);
        expect(ranked[0].share).toBe(70);
        expect(ranked[0].cumulative).toBe(70);
        // Supermercado sola no llega al 80%; Farmacia es la que cruza el corte y
        // por eso entra. Delivery ya explica el resto y queda afuera.
        expect(ranked.map((row) => row.isVital)).toEqual([true, true, false]);
        expect(ranked[1].cumulative).toBe(90);
    });

    it('acepta otro corte para quien quiera mirar mas fino', () => {
        const ranked = rankBySpend([category('Supermercado', 700), category('Farmacia', 300)], 50);

        expect(ranked.map((row) => row.isVital)).toEqual([true, false]);
    });

    it('no marca ninguna vital cuando en el mes no se gasto nada', () => {
        const ranked = rankBySpend([category('Supermercado', 0), category('Farmacia', 0)]);

        expect(ranked.map((row) => row.isVital)).toEqual([false, false]);
        expect(ranked.map((row) => row.share)).toEqual([0, 0]);
        expect(ranked.map((row) => row.cumulative)).toEqual([0, 0]);
    });

    it('devuelve una lista vacia sin romperse', () => {
        expect(rankBySpend([])).toEqual([]);
    });

    it('ignora un gasto invalido en vez de arrastrar NaN al ranking', () => {
        const ranked = rankBySpend([
            category('Rota', Number.NaN),
            category('Supermercado', 400),
            category('Negativa', -100)
        ]);

        expect(ranked[0].category.name).toBe('Supermercado');
        expect(ranked[0].share).toBe(100);
        expect(ranked.every((row) => Number.isFinite(row.share))).toBe(true);
    });

    it('no muta la lista que recibe', () => {
        const input = [category('Delivery', 100), category('Supermercado', 700)];

        rankBySpend(input);

        expect(input.map((row) => row.name)).toEqual(['Delivery', 'Supermercado']);
    });
});
