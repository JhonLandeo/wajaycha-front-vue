// tailwind.config.js
import typography from '@tailwindcss/typography';
import forms from '@tailwindcss/forms';
import aspectRatio from '@tailwindcss/aspect-ratio';
import plugin from 'tailwindcss/plugin';

/** @type {import('tailwindcss').Config} */
export default {
  // Sin esta clave Tailwind 3 usa 'media', y las clases `dark:` responden al
  // sistema operativo sin que la aplicación pueda decidir nada. Con 'class',
  // quien manda es `<html class="dark">` — lo que pone y saca `src/stores/theme.ts`,
  // y lo que los gráficos de ECharts ya observaban con un MutationObserver.
  darkMode: 'class',
  content: [
    "./index.html",
    "./src/**/*.{vue,js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        primary: '#2ECC71',
        secondary: '#F8F8F8',
        dark: '#34495E',
        primaryDark: '#218F50',
        // Los tres verdes de arriba no pueden llevar texto blanco: contra blanco
        // dan 2.1:1 (primary) y 4.1:1 (primaryDark), y WCAG 2.2 AA pide 4.5:1 para
        // texto normal. Estos dos son el mismo tono, corridos en luminosidad hasta
        // pasar el umbral — 4.7:1 y 6.1:1 — y existen para fondos con texto encima.
        primaryDeep: '#1E8449',
        primaryDarker: '#17703C',
        // Nivel 2: el papel del color, no el color. Resuelven claro y oscuro a la
        // vez, así que una plantilla deja de escribir `bg-white dark:bg-neutral-800`.
        // Los valores viven en `src/assets/tokens.css`; un hex en un `.vue` es un
        // defecto (`npm run lint:ui`).
        surface: 'rgb(var(--wj-surface) / <alpha-value>)',
        'surface-raised': 'rgb(var(--wj-surface-raised) / <alpha-value>)',
        'surface-hover': 'rgb(var(--wj-surface-hover) / <alpha-value>)',
        ink: {
          DEFAULT: 'rgb(var(--wj-ink) / <alpha-value>)',
          soft: 'rgb(var(--wj-ink-soft) / <alpha-value>)',
          muted: 'rgb(var(--wj-ink-muted) / <alpha-value>)',
          faint: 'rgb(var(--wj-ink-faint) / <alpha-value>)',
        },
        line: 'rgb(var(--wj-line) / <alpha-value>)',
        'line-soft': 'rgb(var(--wj-line-soft) / <alpha-value>)',
        'line-strong': 'rgb(var(--wj-line-strong) / <alpha-value>)',
        action: {
          DEFAULT: 'rgb(var(--wj-action) / <alpha-value>)',
          strong: 'rgb(var(--wj-action-strong) / <alpha-value>)',
          solid: 'rgb(var(--wj-action-solid) / <alpha-value>)',
        },
        danger: 'rgb(var(--wj-danger) / <alpha-value>)',
        success: 'rgb(var(--wj-success) / <alpha-value>)',
        warning: 'rgb(var(--wj-warning) / <alpha-value>)',
        info: 'rgb(var(--wj-info) / <alpha-value>)',
        ai: 'rgb(var(--wj-ai) / <alpha-value>)',
      },
      spacing: {
        18: '4.5rem',
      },
      fontFamily: {
        sans: ['Poppins', 'Inter', 'sans-serif'],
        mono: ['Fira Code', 'monospace'],
      },
      fontSize: {
        // El extremo inferior de la escala. Existe para que `text-[9px]`,
        // `text-[10px]` y `text-[11px]` dejen de ser la forma de escribir
        // metadatos densos. 11px es el mínimo legible que el proyecto acepta.
        '2xs': ['0.6875rem', { lineHeight: '1rem' }],
        'xs': ['0.75rem', { lineHeight: '1rem' }],
        'sm': ['clamp(0.875rem, 0.85rem + 0.125vw, 0.9375rem)', { lineHeight: '1.5' }],
        'base': ['clamp(1rem, 0.95rem + 0.25vw, 1.125rem)', { lineHeight: '1.6' }],
        'lg': ['clamp(1.125rem, 1rem + 0.625vw, 1.25rem)', { lineHeight: '1.6' }],
        'xl': ['clamp(1.25rem, 1.1rem + 0.75vw, 1.5rem)', { lineHeight: '1.4' }],
        '2xl': ['clamp(1.5rem, 1.25rem + 1.25vw, 2rem)', { lineHeight: '1.3' }],
        '3xl': ['clamp(1.875rem, 1.5rem + 1.875vw, 2.75rem)', { lineHeight: '1.2' }],
        '4xl': ['clamp(2.25rem, 1.75rem + 2.5vw, 3.5rem)', { lineHeight: '1.1' }],
        '5xl': ['clamp(3rem, 2.25rem + 3.75vw, 4.5rem)', { lineHeight: '1.1' }],
      },
      // Escala de apilado. Una plantilla no escribe `z-50`: nombra la capa.
      // Así una hoja puede abrir otra hoja sin que ambas queden en el mismo plano.
      zIndex: {
        base: '0',
        raised: '10',
        sticky: '30',
        dropdown: '40',
        overlay: '50',
        sheet: '60',
        'sheet-nested': '70',
        toast: '9999',
      },
    },
  },
  plugins: [
    typography,
    forms,
    aspectRatio,
    /*
     * `can-hover:` — sólo donde el dispositivo tiene un puntero que puede
     * posarse. Un breakpoint NO sirve para esto: `md:` pregunta cuán ancha es
     * la pantalla, y lo que hay que preguntar es si existe el hover. Una
     * tablet ancha sin mouse contesta distinto a las dos preguntas.
     *
     * Existe porque esconder algo detrás de `group-hover` lo vuelve
     * inalcanzable en táctil — y peor, `opacity-0` sigue siendo clickeable y
     * enfocable: un botón invisible que igual responde al dedo.
     */
    plugin(({ addVariant }) => {
      addVariant('can-hover', '@media (hover: hover)');
    }),
  ],
}