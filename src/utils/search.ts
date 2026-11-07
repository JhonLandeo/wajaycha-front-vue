/**
 * Normaliza un texto para compararlo en búsquedas: minúsculas, sin tildes y
 * sin espacios en los extremos. "Fútbol" y "futbol" tienen que encontrar la
 * misma categoría.
 */
export const normalizeForSearch = (value: string): string =>
  value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();

/**
 * Predicado para la prop `filter-by` de `v-select`.
 *
 * Vue-select llama `filterBy(option, label, search)` por cada opción. Sin esto
 * compara texto plano y una categoría como "Fútbol" no aparece al escribir
 * "futbol".
 */
export const filterOptionByName = (
  _option: { name?: string },
  label: string | null | undefined,
  search: string
): boolean => {
  if (search.trim() === '') {
    return true;
  }

  return normalizeForSearch(String(label ?? '')).includes(normalizeForSearch(search));
};
