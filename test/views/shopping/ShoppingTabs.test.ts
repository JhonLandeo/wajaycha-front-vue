import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/vue';
import userEvent from '@testing-library/user-event';
import { createRouter, createMemoryHistory } from 'vue-router';
import ShoppingTabs from '@/views/shopping/components/ShoppingTabs.vue';

const Blank = { template: '<div />' };

const mountTabs = async (path: string) => {
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [
      { path: '/shopping', name: 'shopping', component: Blank },
      { path: '/shopping/today', name: 'shopping-today', component: Blank },
      { path: '/shopping/menu', name: 'shopping-menu', component: Blank },
      { path: '/shopping/pantry', name: 'shopping-pantry', component: Blank },
      { path: '/shopping/habits', name: 'shopping-habits', component: Blank },
      { path: '/shopping/recipes', name: 'shopping-recipes', component: Blank }
    ]
  });
  await router.push(path);
  await router.isReady();
  render(ShoppingTabs, { global: { plugins: [router] } });

  return router;
};

describe('ShoppingTabs', () => {
  it('offers the six screens of the shopping area as links', async () => {
    await mountTabs('/shopping');

    const links = screen.getAllByRole('link');

    expect(links.map((link) => link.textContent?.trim())).toEqual(['Hoy', 'Plan', 'Menú', 'Despensa', 'Hábitos', 'Recetas']);
    expect(links.map((link) => link.getAttribute('href'))).toEqual([
      '/shopping/today',
      '/shopping',
      '/shopping/menu',
      '/shopping/pantry',
      '/shopping/habits',
      '/shopping/recipes'
    ]);
  });

  it('marks the current screen and only that one', async () => {
    await mountTabs('/shopping/pantry');

    expect(screen.getByRole('link', { name: 'Despensa' })).toHaveAttribute('aria-current', 'page');
    expect(screen.getByRole('link', { name: 'Plan' })).not.toHaveAttribute('aria-current');
    expect(screen.getByRole('link', { name: 'Hábitos' })).not.toHaveAttribute('aria-current');
  });

  it('navigates to the tapped screen and moves the mark with it', async () => {
    const router = await mountTabs('/shopping');

    await userEvent.click(screen.getByRole('link', { name: 'Despensa' }));

    expect(router.currentRoute.value.path).toBe('/shopping/pantry');
    expect(screen.getByRole('link', { name: 'Despensa' })).toHaveAttribute('aria-current', 'page');
    expect(screen.getByRole('link', { name: 'Plan' })).not.toHaveAttribute('aria-current');
  });

  it('is labelled as the navigation of the shopping area', async () => {
    await mountTabs('/shopping');

    expect(screen.getByRole('navigation', { name: 'Secciones de compras' })).toBeInTheDocument();
  });
});
