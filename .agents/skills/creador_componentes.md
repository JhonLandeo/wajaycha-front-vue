# Skill: Generación de Componentes UI (Smart/Dumb)

## Objetivo
Crear componentes visuales modulares, accesibles y estrictamente tipados.

## Ejecución
1. **Definir el Tipo de Componente:** Identificar si es un "Dumb Component" (puramente visual, recibe props) o un "Smart Component" (gestiona estado local o global).
2. **Tipado Estricto (TypeScript):** Generar siempre una `interface` o `type` explícito para las `Props`. Nunca omitir el tipado de los eventos emitidos.
3. **Estilizado (Tailwind CSS):** Utilizar clases utilitarias. Si el componente requiere variaciones (ej. botones primarios/secundarios), implementar un mapa de clases o usar librerías como `clsx` o `tailwind-merge`.
4. **Accesibilidad:** Incluir atributos ARIA necesarios (`aria-label`, `aria-hidden`) y asegurar la navegación por teclado (gestión de `tabindex` y `focus`).