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
  //
  // `.prevent` because a real router-link does not hand the click to the
  // browser either — it routes. Without it jsdom tries a full navigation and
  // prints "Not implemented: navigation" over the run.
  'router-link': {
    props: ['to'],
    template: '<a :href="`/${to.name}`" @click.prevent><slot /></a>'
  }
};

const session = { token: 'jwt', user: { name: 'Jhon Landeo', email: 'jhon@wajaycha.pe' } };

const mountSidebar = (props: Record<string, unknown> = {}) =>
  render(SideBar, { props, global: { stubs } });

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

  /**
   * The event carries the width rather than merely announcing that it moved.
   * The layout has to SYNC its margin, and a layout that toggles on every
   * notice is inverted forever the first time one is missed.
   */
  it('says which width it changed to', async () => {
    const { emitted } = mountSidebar();
    const aside = screen.getByRole('complementary');

    await userEvent.hover(aside);
    await userEvent.unhover(aside);

    expect(emitted()['update-expanded']).toEqual([[true], [false]]);
  });

  // ------------------------------------------------- el cajón de móvil

  /**
   * The bug this whole change exists for: a phone has no hover, so a rail that
   * only widens on hover left navigation as unlabelled icons with no way to
   * read them. Opened as a drawer, the labels are there without hovering
   * anything.
   */
  it('names every section while open as a drawer, with no hover at all', () => {
    mountSidebar({ isDrawerOpen: true });

    expect(screen.getByText('WAJAYCHA')).toBeInTheDocument();

    for (const label of ['Dashboard', 'Pareto', 'Ingreso', 'Categoria', 'Movimientos', 'Importaciones', 'Telegram', 'Duplicados', 'Alimentación', 'Recurrentes']) {
      expect(screen.getByText(label)).toBeInTheDocument();
    }
  });

  it('asks the layout to close it from its own button', async () => {
    const { emitted } = mountSidebar({ isDrawerOpen: true });

    await userEvent.click(screen.getByLabelText('Cerrar menú'));

    expect(emitted().close).toHaveLength(1);
  });

  /**
   * Navigating with the drawer open would leave it covering the screen the user
   * just arrived at. Every link closes it; on desktop this changes nothing,
   * because there the drawer is never open.
   */
  it('closes itself when a section is chosen', async () => {
    const { emitted } = mountSidebar({ isDrawerOpen: true });

    await userEvent.click(within(screen.getByRole('list')).getAllByRole('link')[0]);

    expect(emitted().close).toHaveLength(1);
  });

  it('identifies the signed-in user inside the drawer without hovering', () => {
    useAuthStore().setAuth(session as never);
    mountSidebar({ isDrawerOpen: true });

    expect(screen.getByText('Jhon Landeo')).toBeInTheDocument();
  });

  it('offers every section of the app', () => {
    mountSidebar();

    // Labels only render once expanded, so assert on the navigation list.
    const sections = within(screen.getByRole('list')).getAllByRole('link');

    expect(sections).toHaveLength(10);
    expect(sections.map((link) => link.getAttribute('href'))).toEqual([
      '/dashboard',
      '/pareto',
      '/income',
      '/category',
      '/transaction',
      '/import',
      '/telegram',
      '/duplicates',
      '/shopping',
      '/recurring'
    ]);
  });

  it('names each section once expanded', async () => {
    mountSidebar();

    await userEvent.hover(screen.getByRole('complementary'));

    for (const label of ['Dashboard', 'Pareto', 'Ingreso', 'Categoria', 'Movimientos', 'Importaciones', 'Telegram', 'Duplicados', 'Alimentación', 'Recurrentes']) {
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
