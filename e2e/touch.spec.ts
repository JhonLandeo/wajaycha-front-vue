import { test, expect, devices, type Page } from '@playwright/test';
import { pageOf, refuseUndeclaredCalls, signIn, stub } from './support/api';

/**
 * Lo que pasa donde NO hay hover.
 *
 * Un breakpoint no responde esta pregunta. `md:` pregunta cuan ancha es la
 * pantalla; lo que hay que preguntar es si existe un puntero que pueda posarse,
 * y una tablet ancha sin mouse contesta distinto a las dos cosas. Por eso el
 * contexto de estas pruebas es un dispositivo real emulado y no un viewport
 * angosto: Chromium bajo `devices['Pixel 5']` reporta `hover: none` y
 * `pointer: coarse`, que es lo que lee la variante `can-hover` de Tailwind.
 *
 * La auditoria de `responsive.spec.ts` NO cubre esto: saltea todo elemento con
 * `opacity: 0`, asi que un boton escondido tras un hover inalcanzable le pasa
 * por al lado sin hacer ruido.
 */
test.use({ ...devices['Pixel 5'] });

/** WCAG 2.2 AA, 2.5.8 Target Size (Minimum). */
const MIN_TARGET = 24;

const CATEGORIES = [
  { id: 1, name: 'Mercado', type: 'expense', monthly_budget: 800, spent: 620,
    available_budget: 180, percentage_spent: 78, rule_quantity: 3 }
];

const openCategories = async (page: Page) => {
  await signIn(page);
  await stub(page, '/categories', pageOf(CATEGORIES));
  await page.goto('/category');
};

test.beforeEach(async ({ page }) => {
  await refuseUndeclaredCalls(page);
});

test('el navegador de estas pruebas realmente no tiene hover', async ({ page }) => {
  // Sin esto, los dos tests de abajo podrian pasar por el motivo equivocado:
  // si el contexto reportara `hover: hover`, `can-hover` se aplicaria y estar
  // midiendo el caso de escritorio sin saberlo.
  await page.goto('/login');

  expect(await page.evaluate(() => matchMedia('(hover: none)').matches)).toBe(true);
});

test.describe('acciones de una categoria en tactil', () => {
  const ACCIONES = [
    'Editar la categoría Mercado',
    'Ver las reglas de la categoría Mercado',
    'Eliminar la categoría Mercado'
  ];

  test('se ven sin necesidad de un hover que no existe', async ({ page }) => {
    await openCategories(page);

    // Estaban con `opacity-0` hasta el `group-hover`. En un telefono eso las
    // dejaba invisibles y, peor, seguian siendo clickeables y enfocables.
    for (const nombre of ACCIONES) {
      await expect(page.getByRole('button', { name: nombre })).toBeVisible();
    }
  });

  test('cada una es lo bastante grande para un dedo', async ({ page }) => {
    await openCategories(page);

    for (const nombre of ACCIONES) {
      const caja = await page.getByRole('button', { name: nombre }).boundingBox();
      expect(caja, `${nombre} no tiene caja`).not.toBeNull();
      expect(caja!.width, `${nombre} mide ${caja!.width} de ancho`).toBeGreaterThanOrEqual(MIN_TARGET);
      expect(caja!.height, `${nombre} mide ${caja!.height} de alto`).toBeGreaterThanOrEqual(MIN_TARGET);
    }
  });

  test('editar llega hasta el modal', async ({ page }) => {
    await openCategories(page);
    // El modal pide la categoria completa y el catalogo de bandas. Sin estos
    // dos, `refuseUndeclaredCalls` responde 501 y no se dibuja nada — el test
    // fallaria por falta de datos y no por el gesto, que es lo que se mide.
    await stub(page, '/categories/1', { data: CATEGORIES[0] });
    await stub(page, '/all-pareto-classification', []);

    await page.getByRole('button', { name: 'Editar la categoría Mercado' }).tap();

    // `tap` y no `click`: es el gesto que este dispositivo tiene. Si la accion
    // solo respondiera al mouse, esto lo delata.
    await expect(page.getByRole('heading', { name: 'Editar categoria' })).toBeVisible();
  });

  test('el modal se anuncia como dialogo y se lleva el foco', async ({ page }) => {
    await openCategories(page);
    await stub(page, '/categories/1', { data: CATEGORIES[0] });
    await stub(page, '/all-pareto-classification', []);

    await page.getByRole('button', { name: 'Editar la categoría Mercado' }).tap();

    // El modal traia `aria-hidden="true"` clavado en su raiz —marca de Flowbite
    // cuyo JavaScript lo alterna, dejada en un componente donde `v-if` ya
    // resuelve la visibilidad—, asi que las seis pantallas que lo usan no
    // existian para un lector de pantalla.
    const dialogo = page.getByRole('dialog', { name: 'Editar categoria' });
    await expect(dialogo).toBeVisible();
    await expect(dialogo).toHaveAttribute('aria-modal', 'true');

    // El foco inicial es lo unico que jsdom no sostiene: testing-library reinserta
    // el contenedor despues de montar y lo suelta. Aca se mide de verdad.
    await expect(dialogo).toBeFocused();
  });
});
