import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, within } from '@testing-library/vue';
import userEvent from '@testing-library/user-event';
import { createPinia, setActivePinia } from 'pinia';
import SideBar from '@/components/SideBar.vue';
import AuthRepository from '@/repositories/AuthRepository';
import { useAuthStore } from '@/stores/auth';
import router from '@/router';

vi.mock('@/repositories/AuthRepository', () => ({
  default: { logout: vi.fn() }
}));

vi.mock('@/router', () => ({ default: { push: vi.fn() } }));

const stubs = {
  'v-icon': true,
  // The real router-link renders an anchor WITH an href. Without one the
  // element has no link role, which would quietly hide it from these queries.
  'router-link': {
    props: ['to'],
    template: '<a :href="`/${to.name}`"><slot /></a>'
  }
};

const session = { token: 'jwt', user: { name: 'Jhon Landeo', email: 'jhon@wajaycha.pe' } };

const mountSidebar = () => render(SideBar, { global: { stubs } });

describe('SideBar', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    setActivePinia(createPinia());
  });

  it('starts collapsed, showing only the short mark', () => {
    mountSidebar();

    expect(screen.getByText('WJ')).toBeInTheDocument();
    expect(screen.queryByText('WAJAYCHA')).toBeNull();
  });

  it('expands on hover to show the full name', async () => {
    mountSidebar();

    await userEvent.hover(screen.getByRole('complementary'));

    expect(screen.getByText('WAJAYCHA')).toBeInTheDocument();
  });

  it('collapses again when the pointer leaves', async () => {
    mountSidebar();
    const aside = screen.getByRole('complementary');

    await userEvent.hover(aside);
    await userEvent.unhover(aside);

    expect(screen.getByText('WJ')).toBeInTheDocument();
  });

  it('tells the layout whenever it changes width', async () => {
    const { emitted } = mountSidebar();

    await userEvent.hover(screen.getByRole('complementary'));

    expect(emitted()['update-expanded']).toHaveLength(1);
  });

  it('offers every section of the app', () => {
    mountSidebar();

    // Labels only render once expanded, so assert on the navigation list.
    const sections = within(screen.getByRole('list')).getAllByRole('link');

    expect(sections).toHaveLength(7);
    expect(sections.map((link) => link.getAttribute('href'))).toEqual([
      '/dashboard',
      '/pareto',
      '/category',
      '/transaction',
      '/import',
      '/telegram',
      '/duplicates'
    ]);
  });

  it('names each section once expanded', async () => {
    mountSidebar();

    await userEvent.hover(screen.getByRole('complementary'));

    for (const label of ['Dashboard', 'Pareto', 'Categoria', 'Movimientos', 'Importaciones', 'Telegram', 'Duplicados']) {
      expect(screen.getByText(label)).toBeInTheDocument();
    }
  });

  it('shows nothing about the user when nobody is signed in', () => {
    mountSidebar();

    expect(screen.queryByText('Cerrar sesión')).toBeNull();
  });

  it('identifies the signed-in user once expanded', async () => {
    setActivePinia(createPinia());
    useAuthStore().setAuth(session as never);
    mountSidebar();

    await userEvent.hover(screen.getByRole('complementary'));

    expect(screen.getByText('Jhon Landeo')).toBeInTheDocument();
    expect(screen.getByText('jhon@wajaycha.pe')).toBeInTheDocument();
  });

  it('lets a signed-in user log out even while collapsed', async () => {
    useAuthStore().setAuth(session as never);
    mountSidebar();

    await userEvent.click(screen.getByTitle('Cerrar sesión'));

    expect(AuthRepository.logout).toHaveBeenCalledTimes(1);
  });

  it('sends the user to the login screen after logging out', async () => {
    useAuthStore().setAuth(session as never);
    mountSidebar();

    await userEvent.click(screen.getByTitle('Cerrar sesión'));

    expect(router.push).toHaveBeenCalledWith({ name: 'login' });
  });
});
