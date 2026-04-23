---
trigger: always_on
---

# Estándares de UI/UX y Estilos

## Sistema de Diseño y CSS (Tailwind CSS)
- Priorizar el uso de clases utilitarias (Tailwind) para mantener el bundle CSS mínimo.
- No quemar valores hexadecimales ("hardcodeo") en el código. Usar siempre las variables de diseño definidas en el archivo de configuración (ej. `tailwind.config.js`).
- Mantener un diseño "Mobile-First": construir primero para pantallas móviles y escalar hacia escritorio usando prefijos (`md:`, `lg:`).

## Rendimiento en el Renderizado
- Prevenir re-renderizados innecesarios. Usar memoización (`useMemo`, `useCallback`, o propiedades computadas) al renderizar listas largas, como el historial de transacciones mensuales.
- Evitar el "Prop Drilling" (pasar props a través de múltiples capas). Si un dato debe viajar más de 3 niveles de profundidad, utilizar la API de Contexto o Provide/Inject.

## Accesibilidad (A11y)
- Todo elemento interactivo debe ser accesible por teclado (Focus management).
- Incluir etiquetas `aria-label` en botones con íconos y atributos `alt` en todas las imágenes.