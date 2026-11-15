import { describe, it, expect, beforeEach } from 'vitest';
import { createPinia, setActivePinia } from 'pinia';
import {
  DEFAULT_DASHBOARD_ORDER,
  DEFAULT_HIDDEN_WIDGETS,
  useDashboardLayoutStore,
  type DashboardWidgetId
} from '@/stores/dashboardLayout';

describe('dashboard layout store', () => {
  beforeEach(() => {
    localStorage.clear();
    setActivePinia(createPinia());
  });

  it('starts with the shipped order and hides the weakest panel', () => {
    const layout = useDashboardLayoutStore();

    expect(layout.order).toEqual(DEFAULT_DASHBOARD_ORDER);
    expect(layout.hidden).toEqual(DEFAULT_HIDDEN_WIDGETS);
    expect(layout.effectiveOrder).toEqual(DEFAULT_DASHBOARD_ORDER);
    expect(layout.isVisible('pareto')).toBe(true);
    expect(layout.isVisible('movements')).toBe(false);
  });

  it('hides and shows a widget without losing its place', () => {
    const layout = useDashboardLayoutStore();

    layout.toggle('movements');
    expect(layout.isVisible('movements')).toBe(true);
    expect(layout.order).toEqual(DEFAULT_DASHBOARD_ORDER);

    layout.toggle('movements');
    expect(layout.isVisible('movements')).toBe(false);
  });

  it('moves a widget one position in each direction', () => {
    const layout = useDashboardLayoutStore();

    layout.move('pareto', 1);
    expect(layout.effectiveOrder.slice(0, 2)).toEqual(['pace', 'pareto']);

    layout.move('pareto', -1);
    expect(layout.effectiveOrder.slice(0, 2)).toEqual(['pareto', 'pace']);
  });

  it('refuses moves that would leave the list', () => {
    const layout = useDashboardLayoutStore();
    const before = [...layout.effectiveOrder];

    layout.move('pareto', -1);
    layout.move('movements', 1);
    layout.move('unknown' as DashboardWidgetId, 1);

    expect(layout.effectiveOrder).toEqual(before);
  });

  it('brings a saved layout forward when the catalog changes', () => {
    const layout = useDashboardLayoutStore();
    layout.order = ['trend', 'removed' as DashboardWidgetId];
    layout.hidden = ['pareto', 'removed' as DashboardWidgetId];

    expect(layout.effectiveOrder).toEqual(['trend', 'pareto', 'pace', 'savings', 'movements']);

    layout.reconcile();

    expect(layout.order).toEqual(['trend', 'pareto', 'pace', 'savings', 'movements']);
    expect(layout.hidden).toEqual(['pareto']);
  });

  it('restores the shipped layout', () => {
    const layout = useDashboardLayoutStore();
    layout.order = ['trend'];
    layout.hidden = [];

    layout.reset();

    expect(layout.order).toEqual(DEFAULT_DASHBOARD_ORDER);
    expect(layout.hidden).toEqual(DEFAULT_HIDDEN_WIDGETS);
  });
});
