import { describe, expect, it } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/vue';
import MealThumb from '@/views/shopping/components/MealThumb.vue';

describe('MealThumb', () => {
  it('elige una imagen acorde al plato', () => {
    render(MealThumb, { props: { meal: 'lunch', title: 'Pollo al horno con papas' } });

    expect(screen.getByRole('img', { name: 'Ilustración de Pollo al horno con papas' })).toHaveTextContent('🍗');
  });

  it('muestra la foto cuando la receta tiene una URL', () => {
    render(MealThumb, {
      props: {
        meal: 'lunch',
        title: 'Arroz con pollo',
        imageUrl: 'https://images.unsplash.com/photo-test?w=640'
      }
    });

    expect(screen.getByAltText('Foto de Arroz con pollo')).toHaveAttribute('src', 'https://images.unsplash.com/photo-test?w=640');
  });

  it('vuelve a la ilustración si la foto no carga', async () => {
    render(MealThumb, {
      props: { meal: 'lunch', title: 'Arroz con pollo', imageUrl: 'https://example.test/rota.jpg' }
    });

    await fireEvent.error(screen.getByAltText('Foto de Arroz con pollo'));

    expect(screen.getByRole('img', { name: 'Ilustración de Arroz con pollo' })).toHaveTextContent('🍗');
  });

  it('marca las sobras y usa la comida como respaldo', () => {
    const { container } = render(MealThumb, {
      props: { meal: 'breakfast', title: 'Avena con plátano' }
    });
    expect(container).toHaveTextContent('🥣');

    const leftovers = render(MealThumb, {
      props: { meal: 'dinner', kind: 'leftover' }
    });
    expect(leftovers.container).toHaveTextContent('🍱');
  });
});
