import type {
    ILinePrice,
    IPlanEstimate,
    IPriceAlternative,
    IWholesaleTrend,
    ShoppingUnit,
    TrendDirection
} from "@/interfaces/IShopping";
import { formatCurrency } from "@/utils/formatters";

/**
 * Presentation rules for the shopping screens, kept pure so the rules that are
 * easy to get wrong -- "sin precio" must never become S/ 0.00, "~" marks an
 * equivalence, a partial total must say what it leaves out -- are tested
 * without rendering anything.
 */

export const NO_PRICE_LABEL = 'sin precio';
export const NO_ESTIMATE_LABEL = 'sin estimado';

/** The API has no endpoint for the unit enum, so the picker owns the list. */
export const SHOPPING_UNITS: ShoppingUnit[] = ['kg', 'g', 'l', 'ml', 'unidad', 'atado', 'paquete'];

export const ACQUISITION_SOURCES = [
    { value: 'purchased', label: 'Comprado' },
    { value: 'gift', label: 'Regalo' },
    { value: 'harvested', label: 'Cosechado' }
] as const;

export const acquisitionLabel = (value: string): string =>
    ACQUISITION_SOURCES.find((source) => source.value === value)?.label ?? value;

const PLURALS: Partial<Record<ShoppingUnit, [string, string]>> = {
    unidad: ['unidad', 'unidades'],
    atado: ['atado', 'atados'],
    paquete: ['paquete', 'paquetes']
};

/** `S/ 13.35`, always with a plain space: ICU picks the separator and has changed it between releases. */
export const formatMoney = (value: number): string =>
    formatCurrency(value).replace(/\s/g, ' ');

/** Eloquent sends `decimal:3` as a string (`"1.500"`), so both forms are read. */
export const formatQuantity = (quantity: number | string, unit: ShoppingUnit): string => {
    const amount = Number(quantity);
    const text = new Intl.NumberFormat('es-PE', { maximumFractionDigits: 3 }).format(amount);
    const forms = PLURALS[unit];

    return `${text} ${forms ? forms[amount === 1 ? 0 : 1] : unit}`;
};

const DATE_PREFIX = /^(\d{4})-(\d{2})-(\d{2})/;

/**
 * `2026-09-20` -> `20/09`, and `2026-10-12T00:00:00.000000Z` -> `12/10`.
 *
 * The date is cut by hand and never handed to `new Date`. Laravel serialises a
 * date cast as an ISO datetime at UTC midnight; parsed in Lima (UTC-5) that is
 * the previous evening, and every date would print one day early.
 */
export const formatDayMonth = (value: string | null | undefined): string => {
    const match = DATE_PREFIX.exec(value ?? '');

    return match ? `${match[3]}/${match[2]}` : '';
};

/** What `<input type="date">` accepts. */
export const toDateInput = (value: string | null | undefined): string => {
    const match = DATE_PREFIX.exec(value ?? '');

    return match ? `${match[1]}-${match[2]}-${match[3]}` : '';
};

/** `YYYY-MM-DD` of the given instant in Lima, whatever the machine's own zone is. */
export const todayInLima = (now: Date = new Date()): string =>
    new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Lima' }).format(now);

/** Strictly before today: stock that expires today is still good today. */
export const isExpired = (expiresOn: string | null | undefined, today: string): boolean => {
    const date = toDateInput(expiresOn);

    return date !== '' && date < today;
};

/** Between today and `days` days from today, inclusive. Expired is not "soon". */
export const isExpiringSoon = (
    expiresOn: string | null | undefined,
    today: string,
    days = 7
): boolean => {
    const date = toDateInput(expiresOn);

    if (date === '' || date < today) return false;

    const limit = new Date(`${today}T00:00:00Z`);
    limit.setUTCDate(limit.getUTCDate() + days);

    return date <= limit.toISOString().slice(0, 10);
};

const fold = (text: string): string =>
    text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();

/** Case- and accent-insensitive "contains": a user typing "platano" means "Plátano". */
export const matchesSearch = (name: string, query: string): boolean =>
    fold(name).includes(fold(query));

export const partialNote = (unpricedLines: number): string =>
    `parcial: faltan ${unpricedLines} sin precio`;

export interface IAlternativeView {
    unitPrice: string;
    approximate: boolean;
    stale: boolean;
    staleDate: string | null;
    attribution: string | null;
    sourceLabel: string | null;
}

export type PriceView =
    | { kind: 'absent' }
    | { kind: 'unknown'; label: string }
    | ({
        kind: 'priced';
        cost: string | null;
        alternative: IAlternativeView | null;
    } & IAlternativeView);

/** A usable price is a positive number. Anything else is treated as no price, never as zero. */
const isUsablePrice = (value: number | null | undefined): value is number =>
    typeof value === 'number' && Number.isFinite(value) && value > 0;

const priceText = (value: number, approximate: boolean): string =>
    `${approximate ? '~' : ''}${formatMoney(value)}`;

const alternativeView = (alternative: IPriceAlternative): IAlternativeView => {
    const approximate = alternative.basis === 'equivalence';
    const stale = alternative.state === 'stale';

    return {
        unitPrice: priceText(alternative.unit_price, approximate),
        approximate,
        stale,
        staleDate: stale ? formatDayMonth(alternative.period_end) : null,
        attribution: alternative.attribution ?? null,
        sourceLabel: alternative.source_label ?? null
    };
};

export const describePrice = (price: ILinePrice | null | undefined): PriceView => {
    if (!price) {
        return { kind: 'absent' };
    }

    const known = price.state === 'fresh' || price.state === 'stale';

    if (!known || !isUsablePrice(price.unit_price)) {
        return { kind: 'unknown', label: NO_PRICE_LABEL };
    }

    const approximate = price.basis === 'equivalence';
    const stale = price.state === 'stale';
    const first = price.alternatives?.[0];

    return {
        kind: 'priced',
        unitPrice: priceText(price.unit_price, approximate),
        cost: isUsablePrice(price.estimated_cost) ? priceText(price.estimated_cost, approximate) : null,
        approximate,
        stale,
        staleDate: stale ? formatDayMonth(price.period_end) : null,
        attribution: price.attribution ?? null,
        sourceLabel: price.source_label ?? null,
        alternative: first ? alternativeView(first) : null
    };
};

export type EstimateView =
    | { kind: 'none' }
    | { kind: 'complete'; total: string }
    | { kind: 'partial'; total: string; note: string; unpriced: number }
    | { kind: 'unestimated'; label: string };

export const describeEstimate = (estimate: IPlanEstimate | null | undefined): EstimateView => {
    if (!estimate || estimate.priced_lines + estimate.unpriced_lines === 0) {
        return { kind: 'none' };
    }

    if (estimate.total === null) {
        return { kind: 'unestimated', label: NO_ESTIMATE_LABEL };
    }

    const total = formatMoney(estimate.total);

    if (estimate.is_partial) {
        return {
            kind: 'partial',
            total,
            note: partialNote(estimate.unpriced_lines),
            unpriced: estimate.unpriced_lines
        };
    }

    return { kind: 'complete', total };
};

export interface ITrendView {
    direction: TrendDirection;
    text: string;
    ariaLabel: string;
}

const TREND_ARROWS: Record<TrendDirection, string> = { up: '▲', down: '▼', flat: '▬' };

/** Wholesale is a trend chip and never a price: this view has no amount in soles. */
export const describeTrend = (trend: IWholesaleTrend | null | undefined): ITrendView | null => {
    if (!trend) {
        return null;
    }

    const magnitude = `${new Intl.NumberFormat('es-PE', { maximumFractionDigits: 1 }).format(Math.abs(trend.change_pct))}%`;

    if (trend.direction === 'flat') {
        return {
            direction: 'flat',
            text: `mayorista ${TREND_ARROWS.flat} estable`,
            ariaLabel: 'Precio mayorista: estable'
        };
    }

    return {
        direction: trend.direction,
        text: `mayorista ${TREND_ARROWS[trend.direction]} ${magnitude}`,
        ariaLabel: `Precio mayorista: ${trend.direction === 'up' ? 'subió' : 'bajó'} ${magnitude}`
    };
};

export type ComparisonView =
    | { kind: 'none' }
    | { kind: 'fits' | 'exceeds'; text: string; partialNote: string | null };

/** The figure is a lower bound on spend whenever the estimate is partial, and says so. */
export const describeComparison = (estimate: IPlanEstimate | null | undefined): ComparisonView => {
    const comparison = estimate?.ceiling_comparison;

    if (!estimate || !comparison) {
        return { kind: 'none' };
    }

    const note = estimate.is_partial ? partialNote(estimate.unpriced_lines) : null;

    if (comparison.would_exceed) {
        return {
            kind: 'exceeds',
            text: `superaría el techo por ${formatMoney(Math.abs(comparison.remaining_after_estimate))}`,
            partialNote: note
        };
    }

    return {
        kind: 'fits',
        text: `queda ${formatMoney(comparison.remaining_after_estimate)} después de la compra`,
        partialNote: note
    };
};
