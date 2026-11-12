import { describe, it, expect, vi, beforeEach } from 'vitest';
import AuthRepository from '@/repositories/AuthRepository';
import router from '@/router';

vi.mock('@/repositories/AuthRepository', () => ({
  default: { isAuthenticated: vi.fn() }
}));

const isAuthenticated = AuthRepository.isAuthenticated as unknown as ReturnType<typeof vi.fn>;

describe('shopping routes', () => {
  beforeEach(async () => {
    isAuthenticated.mockReturnValue(true);
    await router.push('/dashboard');
  });

  it.each([
    ['/shopping/today', 'shopping-today'],
    ['/shopping', 'shopping'],
    ['/shopping/plan', 'shopping-plan'],
    ['/shopping/menu', 'shopping-menu'],
    ['/shopping/menu/list', 'shopping-menu-list'],
    ['/shopping/despensa', 'shopping-pantry'],
    ['/shopping/despensa/habitos', 'shopping-habits'],
    ['/shopping/recetario', 'shopping-recipes']
  ])('serves %s as the route "%s"', async (path, name) => {
    await router.push(path);

    expect(router.currentRoute.value.name).toBe(name);
    expect(router.currentRoute.value.fullPath).toBe(path);
  });

  it('shows the screens under one breadcrumb trail rooted at Alimentación', async () => {
    await router.push('/shopping/despensa');
    const crumbs = router.currentRoute.value.matched.map((record) => record.meta.breadcrumb);

    expect(crumbs.filter(Boolean)).toEqual(['Alimentación', 'Despensa']);

    await router.push('/shopping/despensa/habitos');
    expect(
      router.currentRoute.value.matched.map((record) => record.meta.breadcrumb).filter(Boolean)
    ).toEqual(['Alimentación', 'Despensa', 'Hábitos']);

    await router.push('/shopping/menu/list');
    expect(
      router.currentRoute.value.matched.map((record) => record.meta.breadcrumb).filter(Boolean)
    ).toEqual(['Alimentación', 'Menú', 'Compra']);
  });

  it.each(['/shopping/today', '/shopping', '/shopping/plan', '/shopping/menu', '/shopping/menu/list', '/shopping/despensa', '/shopping/despensa/habitos', '/shopping/recetario'])(
    'sends an unauthenticated visitor of %s to the login',
    async (path) => {
      isAuthenticated.mockReturnValue(false);

      await router.push(path);

      expect(router.currentRoute.value.path).toBe('/login');
    }
  );
});
