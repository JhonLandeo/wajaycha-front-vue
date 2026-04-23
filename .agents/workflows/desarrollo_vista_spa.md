---
description: 
---

# Workflow: Scaffold de Nueva Vista / Módulo Frontend

## Trigger
Cuando el usuario solicite "Crear la vista de [Entidad]" o "Construir la pantalla de [Funcionalidad]".

## Secuencia de Pasos
1. **Contrato de Datos (Types):** Crear las interfaces de TypeScript basadas en los requerimientos del backend (DTOs y respuestas de error).
2. **Capa de Servicio (API):** Crear el archivo en `src/services` con los métodos HTTP necesarios (`GET`, `POST`, `PUT`, `DELETE`).
3. **Estado Global/Local:** Si la entidad debe compartirse entre vistas, configurar el Store (Pinia/Zustand/Redux). Si es aislada, preparar el custom hook para el estado local.
4. **Componentes Base (Dumb):** Crear los componentes visuales pequeños necesarios (tarjetas, filas de tabla, inputs personalizados) siguiendo el sistema de diseño en Tailwind CSS.
5. **Componente Principal (Smart/Page):** Construir la vista principal ensamblando los componentes base, inyectando la capa de servicio y manejando los estados de carga y error.
6. **Testing:** Escribir tests utilizando Testing Library para simular las interacciones del usuario (clics, llenado de formularios) y "mockear" las respuestas de la API.
7. **Revisión Final:** Presentar el Diff en el panel de Antigravity asegurando que no existan errores de ESLint, tipos `any`, o problemas de accesibilidad.