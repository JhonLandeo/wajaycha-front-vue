import { computed, ref } from "vue";
import { defineStore } from "pinia";

/**
 * The panels the dashboard can show, in the order they ship today.
 *
 * The catalog is deliberately a list and not a type-only union: the store uses
 * it to reconcile a layout saved before a widget existed, and to append the new
 * one instead of making it invisible forever.
 */
export const DASHBOARD_WIDGETS = [
  "pareto",
  "pace",
  "savings",
  "trend",
  "movements"
] as const;

export type DashboardWidgetId = (typeof DASHBOARD_WIDGETS)[number];

export const DEFAULT_DASHBOARD_ORDER: DashboardWidgetId[] = [...DASHBOARD_WIDGETS];
export const DEFAULT_HIDDEN_WIDGETS: DashboardWidgetId[] = ["movements"];

const isWidgetId = (value: string): value is DashboardWidgetId =>
  (DASHBOARD_WIDGETS as readonly string[]).includes(value);

/**
 * The user's dashboard arrangement.
 *
 * `order` holds every known widget, visible or not, so hiding and showing one
 * does not lose its place. `hidden` is separate for the same reason: a widget
 * you hid last month should come back where it was, not at the end.
 *
 * Persisted with pinia-plugin-persistedstate under the store id. It is per
 * browser, not per account: the layout is a display preference, and the app has
 * one signed-in user per browser in practice.
 */
export const useDashboardLayoutStore = defineStore("dashboardLayout", () => {
  const order = ref<DashboardWidgetId[]>([...DEFAULT_DASHBOARD_ORDER]);
  const hidden = ref<DashboardWidgetId[]>([...DEFAULT_HIDDEN_WIDGETS]);

  /**
   * The saved order with anything persisted from an older catalog cleaned up:
   * unknown ids dropped, widgets added since then appended. Rendering reads
   * this, never `order` directly, so a stale localStorage value cannot hide a
   * new panel.
   */
  const effectiveOrder = computed<DashboardWidgetId[]>(() => {
    const known = order.value.filter(isWidgetId);
    const missing = DASHBOARD_WIDGETS.filter((id) => !known.includes(id));

    return [...known, ...missing];
  });

  const isVisible = (id: DashboardWidgetId): boolean => !hidden.value.includes(id);

  const toggle = (id: DashboardWidgetId): void => {
    hidden.value = isVisible(id)
      ? [...hidden.value, id]
      : hidden.value.filter((item) => item !== id);
  };

  /**
   * Moves one position. The buttons are the keyboard-accessible version of the
   * drag: SortableJS moves a card with a pointer, and a dashboard whose order
   * can only be changed with a mouse is not accessible.
   */
  const move = (id: DashboardWidgetId, offset: -1 | 1): void => {
    const list = [...effectiveOrder.value];
    const index = list.indexOf(id);
    const target = index + offset;

    if (index < 0 || target < 0 || target >= list.length) return;

    [list[index], list[target]] = [list[target], list[index]];
    order.value = list;
  };

  const reset = (): void => {
    order.value = [...DEFAULT_DASHBOARD_ORDER];
    hidden.value = [...DEFAULT_HIDDEN_WIDGETS];
  };

  /**
   * Applies the catalog to whatever was persisted. Called once when the
   * dashboard mounts, after the persistence plugin has hydrated the refs.
   */
  const reconcile = (): void => {
    order.value = [...effectiveOrder.value];
    hidden.value = hidden.value.filter(isWidgetId);
  };

  return {
    order,
    hidden,
    effectiveOrder,
    isVisible,
    toggle,
    move,
    reset,
    reconcile
  };
}, {
  persist: {
    pick: ["order", "hidden"]
  }
});
