## Qué cambia

<!-- Una o dos frases. Si la interfaz cambió, incluye una captura a 390px y otra de escritorio. -->

## Checklist de UI

- [ ] Leí `docs/design/design-system.md` y usé tokens semánticos (`bg-surface`, `text-ink`, `border-line`, `bg-action`).
- [ ] Compuse con los componentes de `src/design/registry.ts`; no inventé uno nuevo.
- [ ] Si agregué un token o un componente, primero lo registré y documenté.
- [ ] `npm run lint:ui` pasa.
- [ ] `npm run test:design` pasa.
- [ ] Probé a 390px y en escritorio, en claro y en oscuro.
- [ ] Navega con teclado: foco visible, `aria-label` en botones con solo icono.
- [ ] La vista declara `loading`, `data` y `error`.

## Checklist general

- [ ] `npm run type-check` pasa.
- [ ] `npm run test:unit` pasa.
- [ ] No hay `console.log`, `debugger` ni código comentado.
