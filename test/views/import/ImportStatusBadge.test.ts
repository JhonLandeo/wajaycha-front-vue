import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/vue';
import ImportStatusBadge from '@/views/import/components/ImportStatusBadge.vue';
import type { ImportStatus } from '@/interfaces/IImport';

const badge = (status: string, label = 'Etiqueta') =>
  render(ImportStatusBadge, { props: { status: status as ImportStatus, label } });

const rendered = (label = 'Etiqueta') => screen.getByText(label);

describe('ImportStatusBadge', () => {
  it('muestra la etiqueta que mandó el backend', () => {
    badge('completed', 'Completado');

    expect(rendered('Completado')).toBeInTheDocument();
  });

  it('pinta de rojo una importación fallida', () => {
    // `failed` es el valor real de `App\\Enums\\ImportStatus` — 5 filas en la
    // base—. El mapa anterior pintaba `error`, que no existe, así que la única
    // importación que urge mirar era la única sin color.
    badge('failed');

    expect(rendered().className).toContain('text-red-700');
  });

  it('no reconoce error ni canceled, que el enum no emite', () => {
    badge('error');
    expect(rendered().className).toContain('text-gray-600');
  });

  it.each([
    ['completed', 'text-green-700'],
    ['processing', 'text-blue-700'],
    ['pending', 'text-yellow-800']
  ])('pinta %s', (status, expected) => {
    badge(status);

    expect(rendered().className).toContain(expected);
  });

  it('cae a un tono neutro ante un estado desconocido en vez de quedarse sin color', () => {
    badge('lo-que-sea');

    expect(rendered().className).toContain('text-gray-600');
  });

  it('el color no es la única señal: el texto dice el estado', () => {
    badge('failed', 'Fallido');

    expect(screen.getByText('Fallido')).toBeInTheDocument();
  });
});
