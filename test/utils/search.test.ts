import { describe, it, expect } from 'vitest';
import { normalizeForSearch, filterOptionByName } from '@/utils/search';

describe('normalizeForSearch', () => {
  it('quita tildes, pasa a minúsculas y recorta espacios', () => {
    expect(normalizeForSearch(' Fútbol ')).toBe('futbol');
  });
});

describe('filterOptionByName', () => {
  it('encuentra una opción con tilde desde una búsqueda sin tilde', () => {
    expect(filterOptionByName({ name: 'Fútbol' }, 'Fútbol', 'futbol')).toBe(true);
  });

  it('no encuentra una opción que no coincide', () => {
    expect(filterOptionByName({ name: 'Fútbol' }, 'Fútbol', 'cine')).toBe(false);
  });

  it('muestra todas las opciones cuando la búsqueda está vacía', () => {
    expect(filterOptionByName({ name: 'Fútbol' }, 'Fútbol', '   ')).toBe(true);
  });

  it('tolera una opción sin etiqueta', () => {
    expect(filterOptionByName({}, null, 'futbol')).toBe(false);
  });
});
