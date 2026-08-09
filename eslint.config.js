import globals from "globals";
import pluginJs from "@eslint/js";
import tseslint from "typescript-eslint";
import pluginVue from "eslint-plugin-vue";


/** @type {import('eslint').Linter.Config[]} */
export default [
  // Build output is not source. ESLint 9 ignores node_modules by default but not
  // dist, so `npm run lint` after `npm run build` reported thousands of errors in
  // generated bundles and buried the 54 real ones.
  // Build output is not source, and neither is anything a tool generates. In
  // particular `.stryker-tmp` holds an instrumented copy of the whole project
  // while mutation testing runs: linting it reported over five thousand errors
  // and buried the real ones all over again.
  {
    ignores: [
      "dist/**",
      "coverage/**",
      ".stryker-tmp/**",
      "reports/**",
      "playwright-report/**",
      "test-results/**"
    ]
  },
  {files: ["**/*.{js,mjs,cjs,ts,vue}"]},
  {files: ["**/*.js"], languageOptions: {sourceType: "script"}},
  {languageOptions: { globals: globals.browser }},
  pluginJs.configs.recommended,
  ...tseslint.configs.recommended,
  ...pluginVue.configs["flat/essential"],
  {files: ["**/*.vue"], languageOptions: {parserOptions: {parser: tseslint.parser}}},
];