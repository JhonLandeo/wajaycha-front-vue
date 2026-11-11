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
    ['/shopping/menu', 'shopping-menu'],
    ['/shopping/menu/list', 'shopping-menu-list'],
    ['/shopping/pantry', 'shopping-pantry'],
    ['/shopping/habits', 'shopping-habits'],
    ['/shopping/recipes', 'shopping-recipes']
  ])('serves %s as the route "%s"', async (path, name) => {
    await router.push(path);

    expect(router.currentRoute.value.name).toBe(name);
    expect(router.currentRoute.value.fullPath).toBe(path);
  });

  it('shows the screens under one breadcrumb trail rooted at Compras', async () => {
    await router.push('/shopping/pantry');
    const crumbs = router.currentRoute.value.matched.map((record) => record.meta.breadcrumb);

    expect(crumbs.filter(Boolean)).toEqual(['Compras', 'Despensa']);

    await router.push('/shopping/habits');
    expect(
      router.currentRoute.value.matched.map((record) => record.meta.breadcrumb).filter(Boolean)
    ).toEqual(['Compras', 'Hábitos']);
  });

  it.each(['/shopping/today', '/shopping', '/shopping/menu', '/shopping/menu/list', '/shopping/pantry', '/shopping/habits', '/shopping/recipes'])(
    'sends an unauthenticated visitor of %s to the login',
    async (path) => {
      isAuthenticated.mockReturnValue(false);

      await router.push(path);

      expect(router.currentRoute.value.path).toBe('/login');
    }
  );
});
