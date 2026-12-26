# Wajaycha — frontend

Vue 3 + TypeScript SPA for **Wajaycha**, a personal finance tracker for the Peruvian market. This is the client; the API and workers live in [wajaycha-back-laravel](https://github.com/JhonLandeo/wajaycha-back-laravel).

![CI](https://github.com/JhonLandeo/wajaycha-front-vue/actions/workflows/ci.yaml/badge.svg?branch=main)
![Vue](https://img.shields.io/badge/Vue-3.5-42b883)
![TypeScript](https://img.shields.io/badge/TypeScript-5.6-3178c6)
![Vite](https://img.shields.io/badge/Vite-5.4-646cff)
![Vitest](https://img.shields.io/badge/tests-1%2C086-brightgreen)
![Playwright](https://img.shields.io/badge/e2e-Playwright-45ba4b)

## What it covers

- **Dashboard** — monthly KPIs, pace, top movements and category breakdown.
- **Pareto analysis** — which few categories explain most of the spending, with classification rules.
- **Transactions** — list, filters, manual entry and split a movement across categories.
- **Income** — income sources with versioned amounts.
- **Categories** — rules and suggestions per category.
- **Imports** — upload Yape exports and bank statements, follow import status.
- **Telegram** — link the capture/coaching channel.
- **Reconciliation** — review duplicate candidates and auto-merged receipts.
- **Shopping & meal planning** — products, pantry, consumption habits, recipes, weekly menu and suggestion previews.
- **Annual recap** — a six-slide story of the year, an editable financial plan, a downloadable share card and an evolution chart.

## Architecture

```
views/ (smart screens) → composables/ → repositories/ (HTTP boundary) → stores/ (Pinia)
```

- **Stack:** Vue 3.5, TypeScript, Vite, Vue Router, Pinia (with persisted state), Tailwind CSS, axios, ECharts.
- **HTTP boundary:** every request goes through `src/repositories/*`; `src/axiosConfig.ts` owns the interceptor, auth token and global error toast. Views never call axios directly.
- **Auth:** bearer token stored client-side; router `beforeEach` guards are a UX convenience — authorization is enforced by the API.
- **UI primitives:** `src/components` (`Button`, `IconButton`, `Card`, `Field`, `BaseSelect`, sheets, dialogs…) are the only controls views may use.
- **Design tokens:** `src/assets/tokens.css` for semantic classes, `src/design/tokens.ts` for things Tailwind can't reach (canvas, charts). A literal hex color in a `.vue`/`.ts` is a lint error.
- **Design system as an executable contract:** `npm run lint:ui` (`scripts/check-ui-contract.mjs`) enforces primitives, tokens, allowed sizes and the component registry. It runs in CI and on pull requests.

## Testing

- **1,086 unit tests** — Vitest + Vue Test Utils + Testing Library. HTTP is intercepted by MSW (`test/msw`), so the suite never reaches a real backend.
- **Coverage is a ratchet**, not an aspiration: 100% statements/lines/functions on `repositories`, `stores` and `utils`; 99% on components; the gate fails the build on regression.
- **Playwright** — end-to-end, visual regression, and an acceptance suite against the real stack.
- **Stryker** — mutation testing runs on a schedule to check that assertions actually catch bugs.
- **Type safety** — `vue-tsc --build --force` runs before build and in CI.

```bash
npm run coverage        # unit tests + thresholds (what CI gates on)
npm run test:e2e        # Playwright end-to-end (backend mocked at network level)
npm run test:visual     # Playwright visual regression
npm run test:mutation   # Stryker mutation report (slow, scheduled)
npm run lint:ui         # UI contract
```

## Getting started

Requirements: Node 20+ and npm. The backend must be running (see the [API repo](https://github.com/JhonLandeo/wajaycha-back-laravel)).

```bash
git clone https://github.com/JhonLandeo/wajaycha-front-vue.git
cd wajaycha-front-vue
npm install
printf 'VITE_APP_BACKEND_URL=http://localhost:8000/api\n' > .env
npm run dev              # Vite dev server on http://localhost:5173
```

`.env.example` isn't shipped; the only required variable is `VITE_APP_BACKEND_URL`. `VITE_GOOGLE_CLIENT_ID` is optional and enables the Google sign-in button.

## CI

| Job | What it does |
|---|---|
| UI contract | Component registry, tokens, primitives and sizes |
| Type check, unit tests and build | `vue-tsc`, coverage gate, production build |
| Lint | ESLint (non-blocking) |
| End-to-end | Playwright specs with network interception |
| Visual regression | Playwright snapshots |
| Acceptance | Full stack against a real backend (when configured) |
| Mutation testing | Stryker, weekly schedule and on-demand |

## Author

**Jhon Landeo** — [LinkedIn](https://www.linkedin.com/in/jhon-percy-landeo-sanchez-4b6b17214/) · [devjhonlandeo.com](https://www.devjhonlandeo.com) · jpls80032017@gmail.com
