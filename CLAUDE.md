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

Read `../docs/design/design-system.md` before writing UI; it is the source of
truth for tokens, primitives and prohibitions. It is also executable:

- `npm run lint:ui` fails on arbitrary text sizes, `min-h-[44px]`, numeric
  `z-*`, hex in `.vue`/`.ts` outside `src/design/`, retired dependencies and a
  new direct `v-select`.
- `npm run test:design` keeps `src/design/registry.ts` in sync with
  `src/components/` and enforces that stable primitives do not import network
  or Pinia.
- `npm run test:visual` compares 13 key screens against committed snapshots.
  Review the diff first; regenerate with `npm run test:visual:update` only when
  the change was intended.
- Compose only with components in `src/design/registry.ts`. A new shared
  component or token is added to the registry/documentation **before** it is
  used. See `../docs/design/ai-ui-contract.md` for the full flow.
- `src/views/transaction/` is the reference module: no color `dark:`, no direct
  `v-select`, no `Swal`, primitives composed instead of raw controls.

- Tailwind utility classes. No hardcoded hex values — use the design tokens in
  the Tailwind config (`bg-surface`, `text-ink`, `border-line`, `bg-action`).
- Mobile-first. Build for the small screen, scale up with `md:` / `lg:`.
- Use computed properties to avoid recomputing on every render, particularly for
  long lists such as monthly transaction history.
- Prop drilling deeper than three levels means `provide` / `inject` instead.
- Every interactive element is keyboard reachable. Icon-only buttons carry
  `aria-label`; images carry `alt`.

## Testing

Three runners, and they do not overlap (Playwright has three separate
configurations):

- **Vitest** (`npm run test:unit`, `npm run coverage`) — pure logic: formatters
  such as Soles currency output, validators, composables. Component behaviour
  through `@testing-library/vue`, from the user's point of view — that an element
  renders and responds to a click, not how it does it internally. `coverage` is
  the command that enforces the thresholds; `test:unit` does not.
- **Playwright** (`npm run test:e2e`) — browser flows against a production build,
  with the API answered by `page.route` so no test can reach a real environment.
  Specs live in `e2e/`.
- **Playwright visual** (`npm run test:visual`) — 13 key screens (desktop light
  and dark, 390px) with empty data and a fixed date. It is a separate project
  from the functional suite and runs on a fresh build: `reuseExistingServer` is
  `false` on purpose.
- **Playwright acceptance** (`npm run test:acceptance`,
  `playwright.acceptance.config.ts`) — the seam UI → API → PostgreSQL with the
  **real backend and no `page.route`**. Specs live in `e2e-acceptance/`; it needs
  the compose stack (`docker compose up -d`) and it writes real rows, so run it
  against a disposable database. Nightly/manual in CI, never per pull request.
- **Stryker** (`npm run test:mutation`) — mutation testing. It is the only number
  that says whether the assertions are worth anything; coverage only says a line
  was executed. Runs on a schedule in CI, not per pull request.

**Cypress was removed on 2026-08-08.** Playwright is the only E2E runner; do not
reintroduce a second one. **Jest is not installed and is not an option.**
`@testing-library/jest-dom` is a matcher library; its name is not a runner. There
is no `format` script and Prettier is not a dependency — `npm run lint` (ESLint)
is the only formatting gate that exists.

Two rules that are easy to get wrong:

- Testing Library only auto-cleans when Vitest runs with `globals: true`, which
  this project does not use. `vitest.setup.ts` calls `afterEach(cleanup)`; without
  it, renders pile up in `document.body` and `screen` matches leftovers.
- Prefer `await flushPromises()` then `getBy*` over `findBy*`. A `findBy*` can
  resolve with a node Vue is about to replace, and the failure reads as
  "element could not be found in the document", which looks like the opposite
  problem.

## Hygiene

No `console.log`, no `debugger`, no commented-out code in a final change. Errors
surface through the UI (toast or inline), not the console.

## Warnings

- `PLAN_REFACTORIZACION.md` is a **2026-04-19 historical audit**, not current
  state. `TransactionView.vue` is now 217 lines and components were extracted.
  See `../docs/decisions/0003-supersede-refactoring-plans.md`.
