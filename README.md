# expenses

This template should help get you started developing with Vue 3 in Vite.

## Recommended IDE Setup

[VSCode](https://code.visualstudio.com/) + [Volar](https://marketplace.visualstudio.com/items?itemName=Vue.volar) (and disable Vetur).

## Type Support for `.vue` Imports in TS

TypeScript cannot handle type information for `.vue` imports by default, so we replace the `tsc` CLI with `vue-tsc` for type checking. In editors, we need [Volar](https://marketplace.visualstudio.com/items?itemName=Vue.volar) to make the TypeScript language service aware of `.vue` types.

## Customize configuration

See [Vite Configuration Reference](https://vite.dev/config/).

## Project Setup

```sh
npm install
```

### Compile and Hot-Reload for Development

```sh
npm run dev
```

### Type-Check, Compile and Minify for Production

```sh
npm run build
```

### Run Unit Tests with [Vitest](https://vitest.dev/)

```sh
npm run test:unit
```

To run them with the coverage thresholds enforced — this is what CI runs:

```sh
npm run coverage
```

### Run End-to-End Tests with [Playwright](https://playwright.dev/)

The first run needs the browser:

```sh
npx playwright install chromium
```

```sh
npm run test:e2e
```

Playwright builds the app and serves it itself, so there is nothing to start
first. The backend is answered by request interception, which means the suite
needs no API running and can never reach a real environment.

To step through the specs in the interactive runner:

```sh
npm run test:e2e:ui
```

### Run Mutation Tests with [Stryker](https://stryker-mutator.io/)

```sh
npm run test:mutation
```

Takes a few minutes. It rewrites the source to introduce bugs on purpose and
reports how many of them the test suite catches — the one number that says
whether the assertions are worth anything. The HTML report lands in
`reports/mutation/`.
