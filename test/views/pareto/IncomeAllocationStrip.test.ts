import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/vue';
import IncomeAllocationStrip from '@/views/pareto/components/IncomeAllocationStrip.vue';

/**
 * La franja que le pone denominador a Pareto.
 *
 * El badge "Configurado: X%" de cada tarjeta mide una banda contra la suma de los
 * presupuestos del usuario, asi que las tres bandas suman 100% aunque la mayor
 * parte del ingreso este sin asignar. Esta franja contesta la otra pregunta, y por
 * eso lo unico que se afirma acá son las dos cifras que dependen del ingreso.
 */

const strip = (income: number, budgeted: number) =>
    render(IncomeAllocationStrip, { props: { income, budgeted } });

describe('IncomeAllocationStrip', () => {
    it('shows what is left unassigned out of the income', () => {
        strip(4232.62, 1724.8);

        expect(screen.getByText(/Sin asignar/)).toBeTruthy();
        expect(screen.getByText(/59\.2%/)).toBeTruthy();
        expect(screen.getByText(/40\.8%/)).toBeTruthy();
    });

    it('relabels the remainder when the budget exceeds the income', () => {
        strip(1000, 1250);

        expect(screen.getByText(/Presupuestaste de mas/)).toBeTruthy();
        expect(screen.queryByText(/Sin asignar/)).toBeNull();
    });

    it('hides the bar and the shares when there is no income to divide by', () => {
        // Alcanzable hoy: agosto 2026 no tiene ningun movimiento de ingreso, asi que
        // este es el estado real de la pantalla con el filtro por defecto. Y es la
        // forma del incidente del 2026-08-19: sin denominador, dividir escupe NaN.
        const { container } = strip(0, 1724.8);

        expect(container.textContent).not.toContain('NaN');
        expect(container.textContent).not.toContain('%');
        expect(container.querySelector('[role="progressbar"]')).toBeNull();
        expect(screen.getByText(/Sin ingresos registrados/)).toBeTruthy();
        // El monto asignado si se muestra: no depende del ingreso.
        expect(screen.getByText(/1,724\.80/)).toBeTruthy();
    });

    it('caps the bar at full width instead of overflowing', () => {
        const { container } = strip(1000, 5000);
        const bar = container.querySelector('[role="progressbar"] > div');

        expect(bar?.getAttribute('style')).toContain('width: 100%');
    });
});
