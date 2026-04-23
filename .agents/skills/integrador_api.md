# Skill: Integración de Servicios de Red (API REST)

## Objetivo
Conectar el frontend con el backend de Laravel manteniendo un contrato de datos estricto.

## Ejecución
1. **Mapeo de DTOs:** Leer la estructura de datos que devuelve el backend y crear interfaces TypeScript idénticas en una carpeta `src/types` o `src/interfaces`.
2. **Aislamiento de Red:** Crear un archivo de servicio en `src/services/` dedicado a la entidad (ej. `TransactionService.ts`).
3. **Gestión de Estados Asíncronos:** Al implementar el llamado a la API dentro de un componente o store, el agente SIEMPRE debe manejar tres estados fundamentales:
   - `isLoading` (para mostrar skeletons o spinners).
   - `data` (la respuesta tipada de la API).
   - `error` (manejo de excepciones y tipado del error del backend).
4. **Resiliencia:** No usar `fetch` o `axios` directamente en las vistas; envolverlos en funciones o custom hooks (ej. `useQuery` o composables) para facilitar el testing y la reutilización.