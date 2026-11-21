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
    ['/shopping/compra', 'shopping-compra'],
    ['/shopping/menu', 'shopping-menu'],
    ['/shopping/despensa', 'shopping-pantry'],
    ['/shopping/habitos', 'shopping-habits'],
    ['/shopping/recetario', 'shopping-recipes']
  ])('serves %s as the route "%s"', async (path, name) => {
    await router.push(path);

    expect(router.currentRoute.value.name).toBe(name);
    expect(router.currentRoute.value.fullPath).toBe(path);
  });

  it('redirects the old pantry habits path to the habits route', async () => {
    await router.push('/shopping/despensa/habitos');

    expect(router.currentRoute.value.name).toBe('shopping-habits');
    expect(router.currentRoute.value.fullPath).toBe('/shopping/habitos');
  });

  it('redirects the two old shopping lists to the unified Compra', async () => {
    await router.push('/shopping/plan');
    expect(router.currentRoute.value.name).toBe('shopping-compra');
    expect(router.currentRoute.value.query.sources).toBe('habits');

    await router.push('/shopping/menu/list');
    expect(router.currentRoute.value.name).toBe('shopping-compra');
    expect(router.currentRoute.value.query.sources).toBe('menu');
  });

  it('shows the screens under one breadcrumb trail rooted at Alimentación', async () => {
    await router.push('/shopping/despensa');
    const crumbs = router.currentRoute.value.matched.map((record) => record.meta.breadcrumb);

    expect(crumbs.filter(Boolean)).toEqual(['Alimentación', 'Despensa']);

    await router.push('/shopping/habitos');
    expect(
      router.currentRoute.value.matched.map((record) => record.meta.breadcrumb).filter(Boolean)
    ).toEqual(['Alimentación', 'Hábitos']);

    await router.push('/shopping/compra');
    expect(
      router.currentRoute.value.matched.map((record) => record.meta.breadcrumb).filter(Boolean)
    ).toEqual(['Alimentación', 'Compra']);
  });

  it.each(['/shopping/today', '/shopping', '/shopping/compra', '/shopping/menu', '/shopping/despensa', '/shopping/habitos', '/shopping/recetario'])(
    'sends an unauthenticated visitor of %s to the login',
    async (path) => {
      isAuthenticated.mockReturnValue(false);

      await router.push(path);

      expect(router.currentRoute.value.path).toBe('/login');
    }
  );
});
