# Plan de Refactorización: Wajaycha Frontend (Vue)

Este documento ha sido generado tras auditar el proyecto bajo las directrices establecidas en `.agents/rules/` (`03-frontend-arquitectura.md`, `04-frontend-ui-ux.md` y `05-frontend-calidad.md`).

## Análisis del Estado Actual

### 1. Fat Components y Violación del Principio "Smart vs Dumb"
El análisis de `src/views/` revela componentes fuertemente centralizados (Fat Components). Por ejemplo, `TransactionView.vue` supera las 400 líneas y acapara múltiples responsabilidades:
- Lógica de obtención y filtrado de datos.
- Manipulación de la interfaz y del DOM de forma imperativa (armando cadenas HTML e inyectándolas en alertas de `SweetAlert2`).
- Lógica de formateo en crudo y reglas de presentación.
**Resultado:** Estos componentes son difíciles de testear y rompen el principio de "Smart vs Dumb" componentes al no delegar partes de de la presentación y comportamiento en subcomponentes aislados.

### 2. Gestión del Estado y Enrutador
- **Estado Global:** La aplicación emplea correctamente **Pinia** para variables globales como la autenticación. 
- **Enrutador:** El archivo `src/router/index.ts` está bien organizado, usando lazy-loading con `import()` y protegiendo de forma concisa las rutas mediante `router.beforeEach`.

### 3. Principales Deudas Técnicas
- **Tipado Flexible (TypeScript):** Infracción de las reglas de arquitectura. Hay un uso considerable del tipo `any` en referencias y bucles clave (por ejemplo: `transactionToEdit = ref<any>(null)`, parámetros iteradores `(transaction: any)` en los callbacks de repositorios). Faltan representaciones estrictas (interfaces/DTOs).
- **Capa de Abstracción Incompleta:** Aunque existe la carpeta `src/repositories/` que intermedia las llamadas HTTP con `axios`, la estructura actual mezcla el consumo y la adaptación de estos servicios dentro del *script setup* de la propia vista.
- **Testing:** No hay evidencias claras de tests unitarios (.spec.ts / .test.ts en los módulos críticos) o tests E2E / de integración visualizados en componentes con Testing Library o Vitest. Es un factor de riesgo alto a la hora de escalar.

### 4. Estructura de Carpetas e "Clean Architecture"
Actualmente, el proyecto carece de una separación en lo que se refiere a los **Casos de Uso** en el plano puramente visual (Hooks / Composables). Convertir la lógica incrustada en las vistas a abstracciones extraídas que exponen estado pre-computado (`sus composables`) ayudaría enormemente de cara a testar la lógica independientemente de la carga en los componentes.

---

## Estrategia Incremental "Slice-by-Slice"

Para refactorizar de forma progresiva sin romper la aplicación, ejecutaremos los siguientes "Task Groups" fase por fase.

### Fase 1: Red de Seguridad (Testing First)
> **Objetivo:** Asegurar una cobertura mínima antes de mover o extraer lógica para afianzar que la lógica de negocio actual persiste y no introduciremos regresiones.

- [ ] **Configurar Entorno de Pruebas:** Instalar y verificar que `@vue/test-utils` y `Testing Library` para Vue 3 estén operativos junto con Vitest.
- [ ] **Pruebas de Funciones Utilitarias:** Extraer helpers presentes en `TransactionView` (ej. formateadores de divisas o `titleFrequencyGeneral`) a un archivo en `src/utils/` y cubrirlos al 100% con tests unitarios.
- [ ] **Tests de Integración (Vistas Base):** Crear tests de componentes para `TransactionView.vue` mockeando los repositorios, para confirmar que los datos se renderizan y las interacciones del modal abren el panel correspondiente.

### Fase 2: Extracción de Tipos (TypeScript) y Capa de Capacidades
> **Objetivo:** Erradicar el uso de "any" y estructurar los contratos de datos garantizando la compatibilidad entre Cliente y Backend.

- [ ] **Habilitar Strict Mode:** Fomentar `strict: true` dentro del `tsconfig` si no está configurado de antemano.
- [ ] **Definición de DTOs y Entidades:** Crear dentro de `src/interfaces` los contratos estrictos `ITransaction`, `ICreateTransactionDTO`, entre otros.
- [ ] **Limpieza de Tipos:** Eliminar por completo el tipado suelto (`any`) de vistas, especialmente de las referencias reactivas `ref<Any>` e imposibilitar validaciones débiles.

### Fase 3: Refactorización de Componentes Base (Dumb Components) y UI
> **Objetivo:** Extraer porciones de UI que complican la lectura en Smart Components hacia pequeñas unidades enfocadas con Tailwind CSS (Mobile First).

- [ ] **Extracción de Modales:** Refactorizar el uso híbrido imperativo/plantilla HTML con SweetAlert2 ubicado en la vista principal, por componentes encapsulados (como `RuleCategoryModal.vue` u otro CustomVueModal) pasándoles `props` y emitiendo el resultado del diálogo.
- [ ] **Dumb Components en Tablas:** Todo diseño complejo interno al template global (ej., la columna con los tags y variaciones dinámicas visuales) deberá separarse en componentes presentacionales limitados (ej. `BadgeTag.vue`, `StatusLabel.vue`).
- [ ] **Garantía de A11y & UI:** Limpiar CSS/variables sueltas, auditar botones sin `aria-label` y asegurar manejo del foco visual según estandar.

### Fase 4: Orquestación en Vistas (Smart Components) y Estado Global
> **Objetivo:** Conseguir que el Vista sirva únicamente para juntar Composables (casos de uso) y montar la vista sin cálculos internos.

- [ ] **Agrupación en Composables:** Desarrollar en `src/composables/useTransactions.ts` la lógica para manejar filtrado de datos, paginación, manipulación local de listas, y comunicación con los Repositorios usando reactividad de bajo acoplamiento (ref & reactive).
- [ ] **Inyección Limpia en la Vista:** En `TransactionView.vue`, el componente se enlazará importando simplemente el composable (ej. `const { getTransactions, filterDashboard, pending } = useTransactions()`) y alimentará mediante bindings a los Dumb Components.
- [ ] **Sanear Performance de Renderizado:** Chequear qué variables complejas pueden necesitar memoización general con `computed` en lugar de estar siendo evaluadas asincrónicamente por la plantilla y mejorar las peticiones a red en cascada.
