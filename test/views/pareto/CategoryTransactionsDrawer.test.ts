import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/vue';
import { flushPromises } from '@vue/test-utils';
import CategoryTransactionsDrawer from '@/views/pareto/components/CategoryTransactionsDrawer.vue';
import TransactionRepository from '@/repositories/TransactionRepository';
import type { IParetoCategory } from '@/interfaces/IPareto';

vi.mock('@/repositories/TransactionRepository', () => ({
    default: { index: vi.fn() }
}));

const indexMock = TransactionRepository.index as unknown as ReturnType<typeof vi.fn>;

const category: IParetoCategory = {
    id: 10,
    name: 'Supermercado',
    monthly_budget: 900,
    budget_period: 'monthly',
    budget_in_window: 900,
    spent: 700,
    type: 'expense'
};

const yearlyCategory: IParetoCategory = {
    ...category,
    id: 20,
    name: 'Seguro',
    monthly_budget: 1200,
    budget_period: 'yearly',
    budget_in_window: 1200,
    spent: 340
};

const renderDrawer = (overrides: Record<string, unknown> = {}) =>
    render(CategoryTransactionsDrawer, {
        props: {
            show: true,
            category,
            year: 2026,
            month: 11,
            transactionsRoute: { name: 'transaction' },
            ...overrides
        },
        global: {
            stubs: {
                RouterLink: { template: '<a><slot /></a>' },
                'v-icon': true
            }
        }
    });

describe('CategoryTransactionsDrawer', () => {
    beforeEach(() => {
        vi.clearAllMocks();
        indexMock.mockResolvedValue({
            data: {
                data: [
                    {
                        id: 1,
                        detail_name: 'Supermercado',
                        amount: 450,
                        date_operation: '2026-11-03',
                        type_transaction: 'expense'
                    }
                ],
                total: 1
            }
        });
    });

    it('pide los movimientos de la categoria en el periodo elegido', async () => {
        renderDrawer();
        await flushPromises();

        expect(indexMock).toHaveBeenCalledWith({
            per_page: 50,
            page: 1,
            category: 10,
            year: 2026,
            month: 11
        });
    });

    it('muestra el conteo y el monto del movimiento', async () => {
        renderDrawer();
        await flushPromises();

        expect(screen.getByText('1 movimiento')).toBeTruthy();
        expect(screen.getByText(/450\.00/)).toBeTruthy();
    });

    it('muestra la parte asignada y el ticket completo cuando el movimiento se repartió', async () => {
        indexMock.mockResolvedValue({
            data: {
                data: [
                    {
                        id: 1,
                        detail_name: 'Supermercado',
                        amount: 100,
                        allocated_amount: 60,
                        date_operation: '2026-11-03',
                        type_transaction: 'expense'
                    }
                ],
                total: 1
            }
        });

        renderDrawer();
        await flushPromises();

        expect(screen.getByText(/60\.00/)).toBeTruthy();
        expect(screen.getByText(/Parte de S\/\s?100\.00/)).toBeTruthy();
    });

    it('ofrece abrir la lista completa en Movimientos', async () => {
        renderDrawer();
        await flushPromises();

        expect(screen.getByText(/Abrir en Movimientos/)).toBeTruthy();
    });

    it('trae todo el año en un sobre y resalta el mes elegido', async () => {
        indexMock.mockResolvedValue({
            data: {
                data: [
                    {
                        id: 1,
                        detail_name: 'Seguro noviembre',
                        amount: 340,
                        date_operation: '2026-11-03',
                        type_transaction: 'expense'
                    },
                    {
                        id: 2,
                        detail_name: 'Seguro marzo',
                        amount: 100,
                        date_operation: '2026-03-10',
                        type_transaction: 'expense'
                    }
                ],
                total: 2
            }
        });

        renderDrawer({ category: yearlyCategory });
        await flushPromises();

        expect(indexMock).toHaveBeenCalledWith({
            per_page: 50,
            page: 1,
            category: 20,
            year: 2026,
            month: null
        });
        expect(screen.getAllByText('Año 2026').length).toBeGreaterThan(0);
        expect(screen.getByText(/1,200\.00/)).toBeTruthy();
        expect(screen.getByText('Noviembre')).toBeTruthy();
        expect(screen.getByText('Seguro marzo')).toBeTruthy();
        expect(screen.getByText('Seguro noviembre').closest('li')).toHaveClass('bg-warning/10');
    });
});
