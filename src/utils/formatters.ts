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
  } catch (error) {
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
