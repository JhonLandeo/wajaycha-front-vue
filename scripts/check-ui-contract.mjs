#!/usr/bin/env node
/**
 * Contrato de UI ejecutable.
 *
 * Verifica las reglas de `docs/design/design-system.md` que una máquina puede
 * comprobar. Es la compuerta que corre en CI (`npm run lint:ui`) y la que debe
 * correr un agente antes de dar por terminada una tarea de interfaz.
 *
 * Bloquea:
 *   1. Tamaños tipográficos arbitrarios (`text-[10px]`) → `text-2xs`.
 *   2. Objetivos táctiles arbitrarios (`min-h-[44px]`) → `min-h-11`.
 *   3. `z-*` numérico → `z-base|raised|sticky|dropdown|overlay|sheet|sheet-nested`.
 *   4. Hexadecimales en `.vue`/`.ts` fuera de `src/design/**`.
 *   5. Dependencias que el design system retiró.
 *   6. `v-select` directo en archivos nuevos (la puerta legal es `BaseSelect`).
 *
 * Avisa, sin bloquear, sobre la deuda que tiene allowlist explícita y sobre los
 * pares `bg-white dark:bg-neutral-800` que todavía no migraron a tokens.
 */

import fs from "node:fs";
import path from "node:path";
import process from "node:process";

const ROOT = process.cwd();
const SRC = path.join(ROOT, "src");
const DESIGN_PREFIX = "src/design/";

const errors = [];
const warnings = [];
const infos = [];

function walk(dir, out = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(full, out);
    else out.push(full);
  }
  return out;
}

const toRelative = (file) => path.relative(ROOT, file).split(path.sep).join("/");

/** Reemplaza comentarios por espacios, conservando los saltos de línea. */
function stripComments(source) {
  const blank = (match) => match.replace(/[^\n]/g, " ");
  return source
    .replace(/<!--[\s\S]*?-->/g, blank)
    .replace(/\/\*[\s\S]*?\*\//g, blank)
    .replace(/(^|[^:\\/])\/\/[^\n]*/g, (match, prefix) =>
      prefix + " ".repeat(match.length - prefix.length),
    );
}

function scanLines(source, pattern, onMatch) {
  source.split("\n").forEach((line, index) => {
    if (pattern.test(line)) onMatch(index + 1, line.trim());
  });
}

const FORBIDDEN_CLASSES = [
  {
    pattern: /text-\[(?:9|10|11)px\]/,
    message: "tamaño tipográfico arbitrario: usa `text-2xs`",
  },
  {
    pattern: /text-\[0\.6rem\]/,
    message: "tamaño tipográfico arbitrario: usa `text-2xs`",
  },
  {
    pattern: /min-h-\[44px\]/,
    message: "objetivo táctil arbitrario: usa `min-h-11`",
  },
  {
    pattern: /\bz-\d+\b/,
    message: "z-index numérico: usa una capa (`z-overlay`, `z-sheet`, ...)",
  },
  {
    pattern: /bg-white dark:bg-neutral-800/,
    message: "par claro/oscuro: usa `bg-surface`",
  },
  {
    pattern: /bg-gray-50 dark:bg-neutral-900(?!\/)/,
    message: "par claro/oscuro: usa `bg-surface-raised`",
  },
];

const BANNED_MODULES = [
  "@heroicons/vue",
  "chart.js",
  "vue-chart-3",
  "vue-i18n",
  "vue-signals",
  "vue3-select-component",
  "@vueform/multiselect",
];

const IMPORT_RE = /(?:from\s+|import\s*\(\s*)["']([^"']+)["']/;

/**
 * Deuda tolerada, con nombre y archivo. Un archivo de esta lista avisa; uno que
 * no está y vuelve a cometer la falta, falla. Cuando la falta desaparece, la
 * entrada queda obsoleta y el script lo dice para que se borre.
 */
const LEGACY = [
  {
    id: "v-select directo",
    test: /<v-select\b/,
    allow: [],
    exempt: ["src/components/BaseSelect.vue"],
    message: "usa `BaseSelect`; es la única puerta legal al select",
    blocksNewFiles: true,
  },
];

const HEX = /#[0-9a-fA-F]{3,8}\b/;

/**
 * Controles nativos tolerados: filas, pestañas, opciones, drag handles y los
 * propios primitivos. La lista solo puede encoger; un archivo nuevo que escriba
 * `<button>` falla.
 */
const RAW_BUTTON_ALLOW = new Set([
  "src/components/BaseBottomSheet.vue",
  "src/components/BaseDrawer.vue",
  "src/components/Button.vue",
  "src/components/IconButton.vue",
  "src/components/ModalDialog.vue",
  "src/components/SideBar.vue",
  "src/components/TablePaginate.vue",
  "src/components/ThemeToggle.vue",
  "src/layouts/MainLayout.vue",
  "src/views/category/CategoryRulesView.vue",
  "src/views/category/CategoryView.vue",
  "src/views/category/components/CategoryCard.vue",
  "src/views/dashboard/components/TopMovements.vue",
  "src/views/import/components/ImportListRow.vue",
  "src/views/pareto/ParetoBandView.vue",
  "src/views/pareto/components/ParetoCategoryRow.vue",
  "src/views/pareto/components/ParetoCategorySheet.vue",
  "src/views/pareto/components/ParetoEnvelopeRow.vue",
  // Recap: indicadores de slide (`role="tablist"`), patrón de pestañas.
  "src/views/recap/AnnualRecapView.vue",
  "src/views/reconciliation/ReconciliationView.vue",
  "src/views/reconciliation/components/AutoMergedReceipt.vue",
  "src/views/shopping/MenuView.vue",
  "src/views/shopping/RecipesView.vue",
  "src/views/shopping/TodayView.vue",
  "src/views/shopping/components/BudgetCategorySheet.vue",
  "src/views/shopping/components/BudgetStrip.vue",
  "src/views/shopping/components/CoveredSection.vue",
  "src/views/shopping/components/FoodBudgetSheet.vue",
  "src/views/shopping/components/HabitForm.vue",
  "src/views/shopping/components/HabitRow.vue",
  "src/views/shopping/components/MenuEntrySheet.vue",
  "src/views/shopping/components/MenuPreviewSheet.vue",
  "src/views/shopping/components/MenuRecipePickerSheet.vue",
  "src/views/shopping/components/MenuSettingsSheet.vue",
  "src/views/shopping/components/PreviewChat.vue",
  "src/views/shopping/components/PantryItemForm.vue",
  "src/views/shopping/components/PantryItemRow.vue",
  "src/views/shopping/components/ProductPicker.vue",
  "src/views/shopping/components/RecipeForm.vue",
  "src/views/transaction/components/TransactionListRow.vue",
]);

/**
 * Medidas de contenido que no tienen equivalente en la escala. `max-*` y `dvh`
 * quedan fuera de la regla; un `min-h-[…]`/`h-[…]`/`w-[…]` nuevo falla.
 */
// `min-h-[340px]`: alto de contenido de la tarjeta de historia del recap,
// fija para que los slides no hagan saltar el layout al cambiar.
const ARBITRARY_SIZE_ALLOW = new Set(["h-[72dvh]", "w-[860px]", "min-h-[340px]"]);
const ARBITRARY_SIZE = /(?<!max-)(?<!min-)(?:min-h|h|w)-\[[^\]]+\]/g;


const files = walk(SRC).filter((file) => /\.(vue|ts|js)$/.test(file));

for (const file of files) {
  const relative = toRelative(file);
  const raw = fs.readFileSync(file, "utf8");
  const source = stripComments(raw);
  const isVue = file.endsWith(".vue");
  const isDesign = relative.startsWith(DESIGN_PREFIX);

  if (isVue) {
    for (const rule of FORBIDDEN_CLASSES) {
      scanLines(source, rule.pattern, (line, text) =>
        errors.push(`${relative}:${line}  ${rule.message}\n    ${text}`),
      );
    }

    if (/<button\b/.test(source) && !RAW_BUTTON_ALLOW.has(relative)) {
      errors.push(
        `${relative}  <button> crudo fuera del catálogo de controles nativos: usa \`Button\`/\`IconButton\` o agrega el archivo a la allowlist con un motivo.`,
      );
    }

    for (const [index, line] of source.split("\n").entries()) {
      for (const match of line.matchAll(ARBITRARY_SIZE)) {
        if (!ARBITRARY_SIZE_ALLOW.has(match[0])) {
          errors.push(
            `${relative}:${index + 1}  tamaño arbitrario \`${match[0]}\`: usa la escala; si es una medida de contenido, agrégalo a ARBITRARY_SIZE_ALLOW.`,
          );
        }
      }
    }
  }

  if (!isDesign) {
    scanLines(source, HEX, (line, text) =>
      errors.push(
        `${relative}:${line}  hexadecimal en un archivo de UI: usa un token de \`@/design/tokens\`\n    ${text}`,
      ),
    );
  }

  for (const module of BANNED_MODULES) {
    const imported = source
      .split("\n")
      .some((line) => {
        const match = line.match(IMPORT_RE);
        if (!match) return false;
        return match[1] === module || match[1].startsWith(`${module}/`);
      });

    if (imported) {
      errors.push(
        `${relative}  dependencia retirada por el design system: \`${module}\``,
      );
    }
  }

  for (const legacy of LEGACY) {
    if (!legacy.test.test(source)) continue;
    if (legacy.exempt?.includes(relative)) continue;

    if (legacy.allow.includes(relative)) {
      warnings.push(`${relative}  deuda tolerada (${legacy.id}): ${legacy.message}`);
    } else if (legacy.blocksNewFiles) {
      errors.push(`${relative}  ${legacy.id}: ${legacy.message}`);
    } else {
      warnings.push(`${relative}  ${legacy.id}: ${legacy.message}`);
    }
  }
}

for (const legacy of LEGACY) {
  for (const allowed of legacy.allow) {
    const stillThere = files
      .filter((file) => toRelative(file) === allowed)
      .some((file) => legacy.test.test(fs.readFileSync(file, "utf8")));

    if (!stillThere) {
      warnings.push(
        `${allowed}  entrada obsoleta en la allowlist de ${legacy.id}: quítala`,
      );
    }
  }
}

if (infos.length > 0) {
  console.log(`\nPendientes de migración (no bloquean): ${infos.length}`);
  for (const info of infos.slice(0, 10)) console.log(`  ${info}`);
  if (infos.length > 10) console.log(`  … y ${infos.length - 10} más`);
}

if (warnings.length > 0) {
  console.log(`\nAvisos (no bloquean): ${warnings.length}`);
  for (const warning of warnings) console.log(`  ${warning}`);
}

if (errors.length > 0) {
  console.error(`\nErrores del contrato de UI: ${errors.length}`);
  for (const error of errors) console.error(`  ${error}`);
  console.error("\nCorrige o agrega el caso a docs/design/design-system.md.\n");
  process.exit(1);
}

console.log(`\nContrato de UI: OK (${files.length} archivos revisados).\n`);
