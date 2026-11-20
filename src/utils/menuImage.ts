/**
 * Imagen del menú semanal, generada en el cliente con Canvas.
 *
 * Sin dependencias ni backend: el menú es una lista corta y lo que se comparte
 * es una foto legible, no un documento. El texto sigue siendo el formato
 * principal; esta imagen es para imprimir o pegar en el grupo familiar.
 */

import { color } from "@/design/tokens";

export interface MenuImageMeal {
    label: string;
    text: string;
}

export interface MenuImageDay {
    label: string;
    date: string;
    meals: MenuImageMeal[];
}

export interface MenuImageInput {
    title: string;
    subtitle: string;
    days: MenuImageDay[];
    footer?: string;
}

export const MENU_IMAGE_WIDTH = 1080;

const PADDING = 64;
const CONTENT_WIDTH = MENU_IMAGE_WIDTH - PADDING * 2;
const GUTTER = 24;

const COLORS = {
    accent: color.actionStrong,
    title: color.brandInk,
    day: color.actionStrong,
    meal: color.brandInk,
    muted: color.inkMuted,
    rule: color.line,
    paper: color.surface
};

const FONTS = {
    title: '700 46px system-ui, -apple-system, Segoe UI, Roboto, sans-serif',
    subtitle: '400 28px system-ui, -apple-system, Segoe UI, Roboto, sans-serif',
    day: '700 32px system-ui, -apple-system, Segoe UI, Roboto, sans-serif',
    meal: '400 27px system-ui, -apple-system, Segoe UI, Roboto, sans-serif',
    footer: '400 22px system-ui, -apple-system, Segoe UI, Roboto, sans-serif'
};

const LINE = {
    title: 58,
    subtitle: 40,
    day: 46,
    meal: 38,
    footer: 30
};

interface TextOp {
    kind: 'text';
    text: string;
    x: number;
    y: number;
    font: string;
    fill: string;
}

interface RectOp {
    kind: 'rect';
    x: number;
    y: number;
    width: number;
    height: number;
    fill: string;
}

type DrawOp = TextOp | RectOp;

interface Layout {
    height: number;
    ops: DrawOp[];
}

/**
 * Divide un texto en líneas que caben en `maxWidth`.
 *
 * Exportado y con `measure` inyectable para poder probarlo sin un Canvas real:
 * la lógica de corte es lo único que puede fallar en silencio.
 */
export function wrapLines(
    text: string,
    maxWidth: number,
    measure: (value: string) => number
): string[] {
    const words = text.trim().split(/\s+/).filter((word) => word !== '');

    if (words.length === 0) {
        return [''];
    }

    const lines: string[] = [];
    let current = '';

    for (const word of words) {
        const candidate = current === '' ? word : `${current} ${word}`;

        if (current === '' || measure(candidate) <= maxWidth) {
            current = candidate;
        } else {
            lines.push(current);
            current = word;
        }
    }

    lines.push(current);

    return lines;
}

export async function renderMenuImage(input: MenuImageInput): Promise<Blob> {
    const measuringContext = document.createElement('canvas').getContext('2d');

    if (measuringContext === null) {
        throw new Error('No se pudo crear el lienzo del menú.');
    }

    const layout = buildLayout(measuringContext, input);
    const canvas = document.createElement('canvas');
    canvas.width = MENU_IMAGE_WIDTH;
    canvas.height = layout.height;

    const context = canvas.getContext('2d');

    if (context === null) {
        throw new Error('No se pudo crear el lienzo del menú.');
    }

    paint(context, layout);

    return await toBlob(canvas);
}

function buildLayout(context: CanvasRenderingContext2D, input: MenuImageInput): Layout {
    const ops: DrawOp[] = [];
    let y = PADDING;

    ops.push({ kind: 'rect', x: 0, y: 0, width: MENU_IMAGE_WIDTH, height: 12, fill: COLORS.accent });

    ops.push({ kind: 'text', text: input.title, x: PADDING, y, font: FONTS.title, fill: COLORS.title });
    y += LINE.title;

    context.font = FONTS.subtitle;
    for (const line of wrapLines(input.subtitle, CONTENT_WIDTH, (value) => context.measureText(value).width)) {
        ops.push({ kind: 'text', text: line, x: PADDING, y, font: FONTS.subtitle, fill: COLORS.muted });
        y += LINE.subtitle;
    }

    y += 12;

    for (const day of input.days) {
        ops.push({
            kind: 'text',
            text: `${day.label} ${day.date}`,
            x: PADDING,
            y,
            font: FONTS.day,
            fill: COLORS.day
        });
        y += LINE.day - 8;

        ops.push({ kind: 'rect', x: PADDING, y, width: CONTENT_WIDTH, height: 1, fill: COLORS.rule });
        y += 14;

        for (const meal of day.meals) {
            context.font = FONTS.meal;
            const lines = wrapLines(
                `${meal.label}: ${meal.text}`,
                CONTENT_WIDTH - GUTTER,
                (value) => context.measureText(value).width
            );

            for (const line of lines) {
                ops.push({
                    kind: 'text',
                    text: line,
                    x: PADDING + GUTTER,
                    y,
                    font: FONTS.meal,
                    fill: COLORS.meal
                });
                y += LINE.meal;
            }

            y += 4;
        }

        y += 18;
    }

    if (input.footer !== undefined && input.footer !== '') {
        ops.push({ kind: 'text', text: input.footer, x: PADDING, y, font: FONTS.footer, fill: COLORS.muted });
        y += LINE.footer;
    }

    return { height: y + PADDING, ops };
}

function paint(context: CanvasRenderingContext2D, layout: Layout): void {
    context.fillStyle = COLORS.paper;
    context.fillRect(0, 0, MENU_IMAGE_WIDTH, layout.height);
    context.textBaseline = 'top';

    for (const op of layout.ops) {
        if (op.kind === 'rect') {
            context.fillStyle = op.fill;
            context.fillRect(op.x, op.y, op.width, op.height);
            continue;
        }

        context.font = op.font;
        context.fillStyle = op.fill;
        context.fillText(op.text, op.x, op.y);
    }
}

function toBlob(canvas: HTMLCanvasElement): Promise<Blob> {
    return new Promise((resolve, reject) => {
        canvas.toBlob((blob) => {
            if (blob === null) {
                reject(new Error('No se pudo generar la imagen del menú.'));
                return;
            }

            resolve(blob);
        }, 'image/png');
    });
}
