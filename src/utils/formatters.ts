import type { IYapeTransaction } from "@/interfaces/ITransaction";

export interface IFrequencyItem {
  name: string;
  count: number;
}

export const titleYape = (data: IYapeTransaction): string => {
  const options: Intl.DateTimeFormatOptions = {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: true,
    // Yape is a Peruvian wallet: this is the operation time in Lima. Pinning it
    // here keeps the string identical on every machine, and under Stryker's dry
    // run, which does not inherit vitest.config.ts's TZ.
    timeZone: 'America/Lima',
  };
  const day = new Date(data.date_operation);
  return new Intl.DateTimeFormat('es-ES', options).format(day);
};

export const titleFrequencyGeneral = (data: string, source_type: string): string[] => {
  if (source_type === 'yape_unmatched') {
    return ['Transaccion de Yape'];
  }
  try {
    const parsedData: IFrequencyItem[] = JSON.parse(data);
    return parsedData.map((item: IFrequencyItem) => {
      return `${item.name} - ${item.count} `;
    });
  } catch {
    return [];
  }
};

export const formatCurrency = (value: number): string => {
  return new Intl.NumberFormat('es-PE', {
    style: 'currency',
    currency: 'PEN',
    minimumFractionDigits: 2
  }).format(value);
};

/**
 * `2026-08-01` -> `1 ago`.
 *
 * The string is split by hand instead of being handed to `new Date(...)`.
 * A bare `YYYY-MM-DD` is parsed by the specification as **UTC midnight**, and
 * Lima is UTC-5: `new Date('2026-08-01')` is the 31st of July here. The list
 * would show every movement one day early, and only for users west of
 * Greenwich — which is every user this product has.
 */
export const formatShortDate = (isoDate: string): string => {
  const [year, month, day] = isoDate.slice(0, 10).split('-').map(Number);
  if (!year || !month || !day) return isoDate;

  return new Intl.DateTimeFormat('es-PE', { day: 'numeric', month: 'short' })
    .format(new Date(year, month - 1, day))
    .replace('.', '');
};
