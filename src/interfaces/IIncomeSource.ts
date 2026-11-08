export type IncomeSourceKind = 'salary' | 'business' | 'other';

export interface IIncomeSourceVersion {
  id: number;
  amount: string;
  effective_from: string;
  effective_to: string | null;
}

export interface IIncomeSource {
  id: number;
  name: string;
  kind: IncomeSourceKind;
  kind_label: string;
  versions: IIncomeSourceVersion[];
}

export interface IIncomeSourcePayload {
  name: string;
  kind: IncomeSourceKind;
  amount: number;
  effective_from: string;
}

export interface IIncomeSourceVersionPayload {
  amount: number;
  effective_from: string;
}

export interface IIncomeSourceClosePayload {
  effective_to: string;
}
