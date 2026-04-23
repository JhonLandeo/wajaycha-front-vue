---
trigger: always_on
---

# Calidad de Código Frontend y Testing

## Flujo de Testing
- **Lógica Pura:** Los formateadores (ej. formateo de moneda a Soles) y validadores deben tener tests unitarios estrictos (Jest / Vitest).
- **Componentes:** Probar el comportamiento desde la perspectiva del usuario usando `Testing Library`. Enfocarse en probar que los elementos renderizan y responden a los clics, no en probar detalles de implementación internos.

## Linter y Buenas Prácticas
- El agente debe respetar las configuraciones de ESLint y Prettier del proyecto. Ningún componente debe generarse con advertencias (warnings).
- Limpieza absoluta: Prohibido dejar sentencias `console.log()`, `debugger` o código comentado en las sugerencias finales. Manejar los errores a través de interfaces de usuario amigables (Toast/Snackbars).