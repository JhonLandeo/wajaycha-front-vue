import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/vue';
import AppBreadcrumbs from '@/components/AppBreadcrumbs.vue';

const { route } = vi.hoisted(() => ({
  route: { matched: [] as unknown[], name: '' as string }
}));

vi.mock('vue-router', () => ({ useRoute: () => route }));

const stubs = {
  'v-icon': true,
  'router-link': { props: ['to'], template: '<a :href="to"><slot /></a>' }
};

const atRoute = (name: string, matched: { path: string; meta: object }[]) => {
  route.name = name;
  route.matched = matched;
  return render(AppBreadcrumbs, { global: { stubs } });
};

describe('AppBreadcrumbs', () => {
  beforeEach(() => {
    route.matched = [];
    route.name = '';
  });

  it('always offers a way back home', () => {
    atRoute('transaction', []);

    expect(screen.getByText('Inicio')).toBeInTheDocument();
  });

  it('lists the labelled segments of the current route', () => {
    atRoute('transaction', [
      { path: '/transactions', meta: { breadcrumb: 'Movimientos' } },
      { path: '/transactions/1', meta: { breadcrumb: 'Detalle' } }
    ]);

    expect(screen.getByText('Movimientos')).toBeInTheDocument();
    expect(screen.getByText('Detalle')).toBeInTheDocument();
  });

  it('skips route records that carry no breadcrumb label', () => {
    atRoute('transaction', [
      { path: '/', meta: {} },
      { path: '/transactions', meta: { breadcrumb: 'Movimientos' } }
    ]);

    // Home plus the one labelled segment, nothing for the unlabelled record.
    expect(screen.getAllByRole('listitem')).toHaveLength(2);
  });

  it('links every segment except the one the user is on', () => {
    atRoute('transaction', [
      { path: '/transactions', meta: { breadcrumb: 'Movimientos' } },
      { path: '/transactions/1', meta: { breadcrumb: 'Detalle' } }
    ]);

    expect(screen.getByText('Movimientos').closest('a')).toHaveAttribute('href', '/transactions');
    expect(screen.getByText('Detalle').closest('a')).toBeNull();
  });

  it('does not repeat Inicio as a crumb while on the dashboard', () => {
    atRoute('dashboard', [{ path: '/dashboard', meta: { breadcrumb: 'Dashboard' } }]);

    expect(screen.queryByText('Dashboard')).toBeNull();
    expect(screen.getAllByRole('listitem')).toHaveLength(1);
  });

  it('still shows a Dashboard crumb when it is only a parent of the current route', () => {
    atRoute('transaction', [
      { path: '/dashboard', meta: { breadcrumb: 'Dashboard' } },
      { path: '/transactions', meta: { breadcrumb: 'Movimientos' } }
    ]);

    expect(screen.getByText('Dashboard')).toBeInTheDocument();
  });

  it('is announced as a breadcrumb trail', () => {
    atRoute('transaction', []);

    expect(screen.getByRole('navigation', { name: 'Breadcrumb' })).toBeInTheDocument();
  });
});
