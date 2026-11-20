/**
 * Valores de color que Tailwind no puede aplicar por sí solo.
 *
 * Las plantillas nombran tokens semánticos (`bg-surface`, `text-ink-muted`,
 * `border-line`). Este módulo existe para lo que no pasa por una clase: canvas
 * de ECharts, estilos inline y configuración de librerías de terceros.
 *
 * Es el ÚNICO lugar de `src/` donde puede vivir un hexadecimal fuera de
 * `src/assets/**`. Si hace falta un color nuevo, se agrega aquí y en
 * `docs/design/design-system.md` ANTES de usarlo. `npm run lint:ui` falla si un
 * `.vue` o `.ts` vuelve a escribir un color literal.
 */

export const color = {
  action: '#2ECC71',
  actionStrong: '#1E8449',
  actionDarker: '#17703C',
  actionSolid: '#1E8449',
  surface: '#FFFFFF',
  surfaceDark: '#262626',
  surfaceHover: '#F3F4F6',
  surfaceHoverDark: '#404040',
  raised: '#F8F8F8',
  raisedDark: '#171717',
  ink: '#111827',
  inkSoft: '#374151',
  inkSoftDark: '#D4D4D4',
  inkDark: '#F5F5F5',
  inkMuted: '#6B7280',
  inkMutedDark: '#A3A3A3',
  inkFaint: '#9CA3AF',
  inkFaintDark: '#737373',
  inkDisabled: '#D1D5DB',
  inkDisabledDark: '#525252',
  line: '#E5E7EB',
  lineSoft: '#F3F4F6',
  lineStrong: '#D1D5DB',
  lineStrongDark: '#525252',
  lineDark: '#404040',
  danger: '#DC2626',
  dangerDark: '#F87171',
  success: '#047857',
  successDark: '#6EE7B7',
  warning: '#B45309',
  warningDark: '#FCD34D',
  info: '#1D4ED8',
  infoDark: '#93C5FD',
  ai: '#6D28D9',
  aiDark: '#A78BFA',
  brandInk: '#34495E',
} as const;

/**
 * Paleta decorativa de los avatares de categoría.
 *
 * No es semántica: el color identifica una categoría, no un estado. Se queda en
 * hex fijos —y no en tokens de estado— porque los tokens de estado cambian a
 * tonos claros en modo oscuro y el inicial blanco dejaría de contrastar.
 */
export const avatarPalette = [
  '#2563EB',
  '#7C3AED',
  '#4F46E5',
  '#0D9488',
  '#059669',
  '#EA580C',
  '#E11D48',
  '#9333EA',
] as const;

export const chartSeries = {
  green: '#10B981',
  red: '#EF4444',
  blue: '#3B82F6',
  blueLight: '#60A5FA',
  blueDark: '#2563EB',
  amber: '#F59E0B',
  rose: '#F43F5E',
  muted: '#9CA3AF',
} as const;

export interface ChartTheme {
  tooltipBg: string;
  tooltipBorder: string;
  tooltipText: string;
  shadow: string;
  legend: string;
  axis: string;
  grid: string;
  series: typeof chartSeries;
}

/**
 * Tema de ECharts para el modo claro u oscuro.
 *
 * ECharts dibuja en canvas: no lee variables CSS ni clases de Tailwind. Por eso
 * el tema se resuelve en TS y los componentes de gráfico no vuelven a escribir
 * un color.
 */
export function chartTheme(isDark: boolean): ChartTheme {
  return {
    tooltipBg: isDark ? color.surfaceDark : color.surface,
    tooltipBorder: isDark ? color.lineDark : color.lineSoft,
    tooltipText: isDark ? color.inkDark : color.inkSoft,
    shadow: 'rgba(0, 0, 0, 0.1)',
    legend: isDark ? color.inkMutedDark : color.inkMuted,
    axis: isDark ? color.inkFaintDark : color.inkFaint,
    grid: isDark ? color.surfaceDark : color.lineSoft,
    series: chartSeries,
  };
}

/**
 * Tooltip flotante del `v-tooltip`. Vive fuera de la aplicación, inyectado en
 * `<body>`, así que no hereda el tema ni las utilidades de Tailwind.
 */
export const tooltip = {
  background: '#1E293B',
  text: '#F8FAFC',
  shadow: '0 10px 15px -3px rgba(0, 0, 0, 0.2), 0 4px 6px -2px rgba(0, 0, 0, 0.1)',
  border: 'rgba(255, 255, 255, 0.1)',
} as const;

/**
 * `rgba()` a partir de un hexadecimal, para los degradados de área de ECharts.
 * Acepta `#RGB` y `#RRGGBB`.
 */
export function withAlpha(hex: string, alpha: number): string {
  const value = hex.replace('#', '');
  const full = value.length === 3
    ? value.split('').map((char) => char + char).join('')
    : value;

  const red = Number.parseInt(full.slice(0, 2), 16);
  const green = Number.parseInt(full.slice(2, 4), 16);
  const blue = Number.parseInt(full.slice(4, 6), 16);

  return `rgba(${red}, ${green}, ${blue}, ${alpha})`;
}
