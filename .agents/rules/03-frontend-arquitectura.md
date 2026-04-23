---
trigger: always_on
---

# Estándares de Arquitectura Frontend (SPA / Componentes)

## TypeScript Obligatorio (Strict Mode)
- Todo el código nuevo debe escribirse en TypeScript (`strict: true`).
- ESTRICTAMENTE PROHIBIDO el uso del tipo `any`. Si el tipo es desconocido, usar `unknown` o definir la interfaz/tipo correspondiente (ej. DTOs que coincidan con el backend).

## Patrón de Componentes (Separation of Concerns)
- **Dumb Components (Presentacionales):** Se limitan a recibir `props` y emitir `events`. No pueden contener lógica de negocio ni hacer llamadas a la API.
- **Smart Components (Vistas/Páginas):** Son los únicos que deben comunicarse con el estado global y orquestar a los Dumb Components.
- **Capa de Servicios de Red:** Las llamadas a la API (Fetch/Axios) nunca deben estar dentro del componente. Deben abstraerse en hooks/composables dentro de un directorio `src/services/` o `src/api/`.

## Gestión del Estado
- Preferir siempre el estado local dentro del componente.
- Usar gestores de estado global (Zustand, Redux, Pinia) EXCLUSIVAMENTE para datos que deben compartirse a través de toda la aplicación (ej. Datos de sesión, Tema oscuro/claro, Alertas globales).