import { afterEach, describe, expect, it, vi } from 'vitest';
import { renderMenuImage, wrapLines, type MenuImageInput } from '@/utils/menuImage';

const input: MenuImageInput = {
    title: 'Menú semanal',
    subtitle: 'Semana del 9 al 15 de noviembre',
    days: [
        {
            label: 'Lunes',
            date: '9 nov',
            meals: [{ label: 'Almuerzo', text: 'Arroz con pollo' }]
        }
    ],
    footer: 'Wajaycha · menú semanal'
};

function fakeContext() {
    return {
        font: '',
        fillStyle: '',
        textBaseline: 'alphabetic',
        measureText: vi.fn((text: string) => ({ width: text.length * 20 }) as TextMetrics),
        fillRect: vi.fn(),
        fillText: vi.fn()
    };
}

function stubCanvas(context: ReturnType<typeof fakeContext>) {
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(
        context as unknown as CanvasRenderingContext2D
    );
    vi.spyOn(HTMLCanvasElement.prototype, 'toBlob').mockImplementation((callback) => {
        callback(new Blob(['png'], { type: 'image/png' }));
    });
}

afterEach(() => vi.restoreAllMocks());

describe('wrapLines', () => {
    it('keeps a short text on a single line', () => {
        expect(wrapLines('hola mundo', 100, (value) => value.length)).toEqual(['hola mundo']);
    });

    it('breaks on word boundaries when the line would overflow', () => {
        expect(wrapLines('uno dos tres cuatro', 7, (value) => value.length)).toEqual([
            'uno dos',
            'tres',
            'cuatro'
        ]);
    });

    it('returns an empty line for an empty text', () => {
        expect(wrapLines('   ', 100, (value) => value.length)).toEqual(['']);
    });

    it('keeps a word longer than the line on its own row instead of looping', () => {
        expect(wrapLines('supercalifragilistico', 5, (value) => value.length)).toEqual([
            'supercalifragilistico'
        ]);
    });
});

describe('renderMenuImage', () => {
    it('draws the title, the days and the meals, and returns a PNG', async () => {
        const context = fakeContext();
        stubCanvas(context);

        const blob = await renderMenuImage(input);

        expect(blob.type).toBe('image/png');
        expect(context.fillText).toHaveBeenCalledWith('Menú semanal', 64, expect.any(Number));
        expect(context.fillText).toHaveBeenCalledWith('Lunes 9 nov', 64, expect.any(Number));
        expect(context.fillText).toHaveBeenCalledWith('Almuerzo: Arroz con pollo', 88, expect.any(Number));
        expect(context.fillText).toHaveBeenCalledWith('Wajaycha · menú semanal', 64, expect.any(Number));
        expect(context.fillRect).toHaveBeenCalled();
    });

    it('wraps a long meal across several lines', async () => {
        const context = fakeContext();
        stubCanvas(context);

        await renderMenuImage({
            ...input,
            days: [
                {
                    label: 'Martes',
                    date: '10 nov',
                    meals: [{ label: 'Cena', text: 'Sopa de verduras con pollo y arroz integral' }]
                }
            ]
        });

        const texts = context.fillText.mock.calls.map(([text]) => text);

        expect(texts).not.toContain('Cena: Sopa de verduras con pollo y arroz integral');
        expect(texts.some((text) => text.startsWith('Cena:'))).toBe(true);
        expect(texts.some((text) => text.includes('integral'))).toBe(true);
    });

    it('fails loudly when the canvas has no 2D context', async () => {
        vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null);

        await expect(renderMenuImage(input)).rejects.toThrow('No se pudo crear el lienzo del menú.');
    });

    it('fails when only the drawing canvas has no 2D context', async () => {
        const context = fakeContext();
        vi.spyOn(HTMLCanvasElement.prototype, 'getContext')
            .mockReturnValueOnce(context as unknown as CanvasRenderingContext2D)
            .mockReturnValueOnce(null);

        await expect(renderMenuImage(input)).rejects.toThrow('No se pudo crear el lienzo del menú.');
    });

    it('fails when the browser returns no blob', async () => {
        const context = fakeContext();
        vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(
            context as unknown as CanvasRenderingContext2D
        );
        vi.spyOn(HTMLCanvasElement.prototype, 'toBlob').mockImplementation((callback) => callback(null));

        await expect(renderMenuImage(input)).rejects.toThrow('No se pudo generar la imagen del menú.');
    });
});
