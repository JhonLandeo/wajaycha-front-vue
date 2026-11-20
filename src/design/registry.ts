/**
 * Catálogo de los componentes compartidos de `src/components/`.
 *
 * Es el "vocabulario cerrado" del design system: una vista compone con lo que
 * está acá, no inventa un componente nuevo en el momento. Si hace falta uno,
 * primero se crea, se registra y se documenta; después se usa.
 *
 * `npm run test:design` verifica que este archivo y la carpeta no se separen:
 * un `.vue` sin entrada falla, una entrada sin archivo también.
 *
 * Las capas y los estados son los de `docs/design/design-system.md` §5.1.
 */

export type ComponentLayer = "primitive" | "compound" | "pattern";

export type ComponentStatus = "stable" | "beta" | "alpha" | "refactor";

export interface RegistryEntry {
  /** Nombre del archivo, con extensión, para comparar contra la carpeta. */
  name: string;
  /** Ruta relativa a la raíz del repositorio. */
  path: string;
  layer: ComponentLayer;
  status: ComponentStatus;
  /**
   * Una primitiva con estado global lee Pinia aunque no haga red. El contrato
   * de primitiva la admite solo si el estado es el tema de la aplicación.
   */
  stateful?: boolean;
  /** Por qué no es estable, cuando aplica. */
  note?: string;
}

export const COMPONENT_REGISTRY: readonly RegistryEntry[] = [
  {
    name: "AppBreadcrumbs.vue",
    path: "src/components/AppBreadcrumbs.vue",
    layer: "compound",
    status: "beta",
  },
  {
    name: "AsyncBoundary.vue",
    path: "src/components/AsyncBoundary.vue",
    layer: "pattern",
    status: "beta",
    note: "Creado el 2026-11-19; falta revisión visual a 390px y en oscuro.",
  },
  {
    name: "Badge.vue",
    path: "src/components/Badge.vue",
    layer: "primitive",
    status: "beta",
    note: "Creado el 2026-11-19; los estados usan los tokens success/warning/info.",
  },
  {
    name: "BaseBottomSheet.vue",
    path: "src/components/BaseBottomSheet.vue",
    layer: "compound",
    status: "beta",
    note: "Necesita foco atrapado verificable y z-index por capa.",
  },
  {
    name: "BaseDrawer.vue",
    path: "src/components/BaseDrawer.vue",
    layer: "compound",
    status: "beta",
  },
  {
    name: "BaseDynamicFilter.vue",
    path: "src/components/BaseDynamicFilter.vue",
    layer: "pattern",
    status: "alpha",
    note: "Compone selects y no debería conocer la red.",
  },
  {
    name: "BaseSelect.vue",
    path: "src/components/BaseSelect.vue",
    layer: "primitive",
    status: "stable",
  },
  {
    name: "BaseSwitch.vue",
    path: "src/components/BaseSwitch.vue",
    layer: "primitive",
    status: "beta",
    note: "Falta el estado de error.",
  },
  {
    name: "Button.vue",
    path: "src/components/Button.vue",
    layer: "primitive",
    status: "beta",
    note: "Reemplaza .btn-primary/.btn-outline; primario usa bg-action-solid por contraste.",
  },
  {
    name: "Card.vue",
    path: "src/components/Card.vue",
    layer: "compound",
    status: "beta",
    note: "Reemplaza las clases .card/.card-lg.",
  },
  {
    name: "ConfirmDialog.vue",
    path: "src/components/ConfirmDialog.vue",
    layer: "compound",
    status: "beta",
    note: "Depende de ModalDialog; se promueve cuando ese unifique su contrato.",
  },
  {
    name: "EmptyState.vue",
    path: "src/components/EmptyState.vue",
    layer: "compound",
    status: "beta",
  },
  {
    name: "Field.vue",
    path: "src/components/Field.vue",
    layer: "primitive",
    status: "beta",
    note: "Envuelve etiqueta, control, ayuda y error; el control entra por slot.",
  },
  {
    name: "IconButton.vue",
    path: "src/components/IconButton.vue",
    layer: "primitive",
    status: "stable",
  },
  {
    name: "ModalDialog.vue",
    path: "src/components/ModalDialog.vue",
    layer: "compound",
    status: "beta",
    note: "Duplica el rol de BaseBottomSheet; unificar contrato.",
  },
  {
    name: "SideBar.vue",
    path: "src/components/SideBar.vue",
    layer: "compound",
    status: "refactor",
    note: "Estado duplicado con MainLayout.",
  },
  {
    name: "TablePaginate.vue",
    path: "src/components/TablePaginate.vue",
    layer: "compound",
    status: "beta",
    note: "Tabla y paginación en un solo archivo.",
  },
  {
    name: "ThemeToggle.vue",
    path: "src/components/ThemeToggle.vue",
    layer: "primitive",
    status: "stable",
    stateful: true,
    note: "Única primitiva que lee un store, el del tema.",
  },
] as const;

export const STABLE_PRIMITIVES = COMPONENT_REGISTRY.filter(
  (entry) => entry.layer === "primitive" && entry.status === "stable",
);
