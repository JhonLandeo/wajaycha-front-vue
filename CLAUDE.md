# wajaycha-front-vue

Vue 3 + TypeScript SPA. Client of the Laravel API — it holds **no domain
ownership**.

## Read the shared context first

This repository is part of the Wajaycha workspace. Domain language, architecture
diagrams, and accepted decisions live one level up:

- `../CLAUDE.md` — workspace entry point
- `../docs/domain/ubiquitous-language.md` — **the API's terms mean something specific; do not rename them in the client**
- `../docs/architecture/c4-2-containers.md` — where this SPA sits
- `../docs/architecture/technical-debt.md` — verified outstanding issues

## Architecture

**TypeScript, strict.** All new code is TypeScript with `strict: true`. `any` is
forbidden — use `unknown` or declare the interface, which for API payloads means
a type that mirrors what the backend actually returns.

**Container / presentational split.**

- *Presentational* components take `props` and emit `events`. No business logic,
  no network calls.
- *Container* components (views, pages) are the only ones that talk to global
  state and orchestrate presentational components.

**Network access goes through `src/repositories/`.** Not `src/services/`, not
`src/api/`, and never inside a component. This directory is the anti-corruption
boundary against the API: the relationship to the backend is **conformist**, so
every shape adaptation belongs here and nowhere else. Contracts live in
`src/repositories/interfaces/`.

**State.** Prefer local component state. Pinia is for data genuinely shared
across the application — session, theme, global alerts. It is the only state
manager in this project.

**Async state has three parts.** Any call through a repository handles loading,
data, and error explicitly. A view that renders data without a loading and an
error path is incomplete.

## UI and UX

- Tailwind utility classes. No hardcoded hex values — use the design tokens in
  the Tailwind config.
- Mobile-first. Build for the small screen, scale up with `md:` / `lg:`.
- Use computed properties to avoid recomputing on every render, particularly for
  long lists such as monthly transaction history.
- Prop drilling deeper than three levels means `provide` / `inject` instead.
- Every interactive element is keyboard reachable. Icon-only buttons carry
  `aria-label`; images carry `alt`.

## Testing

Two runners, and they do not overlap:

- **Vitest** (`npm run test:unit`) — pure logic: formatters such as Soles
  currency output, validators, composables. Component behaviour through
  `@testing-library/vue`, from the user's point of view — that an element renders
  and responds to a click, not how it does it internally.
- **Cypress** (`npm run test:e2e`) — end-to-end flows.

**Jest is not installed and is not an option.** `@testing-library/jest-dom` is a
matcher library; its name is not a runner. There is no `format` script and
Prettier is not a dependency — `npm run lint` (ESLint) is the only formatting
gate that exists.

## Hygiene

No `console.log`, no `debugger`, no commented-out code in a final change. Errors
surface through the UI (toast or inline), not the console.

## Warnings

- `PLAN_REFACTORIZACION.md` is a **2026-04-19 historical audit**, not current
  state. `TransactionView.vue` is now 217 lines and components were extracted.
  See `../docs/decisions/0003-supersede-refactoring-plans.md`.
