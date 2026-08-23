import { onUnmounted, ref, type Ref } from "vue";

/**
 * Reactive answer to a CSS media query.
 *
 * This exists for the cases CSS alone cannot cover: when the small screen and
 * the large screen need *different markup*, not the same markup styled
 * differently. Hiding one of two variants with `hidden md:block` renders both,
 * which duplicates every row in the DOM — and with it every accessible name a
 * test or a screen reader walks over.
 *
 * `matchMedia` is guarded the same way `stores/theme.ts` guards it: jsdom does
 * not implement it, so a component that calls this must still render. It falls
 * back to `false`, which means the desktop branch is what a test sees unless it
 * stubs `matchMedia` on purpose.
 */
export function useMediaQuery(query: string): Ref<boolean> {
  const matches = ref(false);

  if (typeof window.matchMedia !== "function") return matches;

  const mql = window.matchMedia(query);
  matches.value = mql.matches;

  const onChange = (event: MediaQueryListEvent) => {
    matches.value = event.matches;
  };

  mql.addEventListener("change", onChange);
  onUnmounted(() => mql.removeEventListener("change", onChange));

  return matches;
}

/**
 * Below Tailwind's `md` (768px). Kept here so the number lives in one place —
 * a component that writes `(max-width: 767.98px)` inline is a breakpoint that
 * will drift away from `tailwind.config.js` without anyone noticing.
 */
export const useIsMobile = (): Ref<boolean> => useMediaQuery("(max-width: 767.98px)");
