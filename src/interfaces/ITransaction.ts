import type { ICategory } from "@/interfaces/ICategory";

export interface IYapeTransaction {
  amount: number;
  message: string | null;
  date_operation: Date | string;
  type_transaction: string;
  is_manual: boolean;
  detail_name?: string;
}

export interface ITransaction {
  id: number;
  detail_name: string;
  amount: number;
  date_operation: string;
  type_transaction: string;
  is_manual: boolean;
  category_id: number | null;
  category: ICategory | { id: null };
  source_type: string;
  frequency: number;
  frequency_general?: string;
  suggest_name?: string;
  message?: string;
  name?: string;
  detail_id?: number | null;
  detail?: Record<string, any>;
  tags?: { tag: string }[];
  yape_trans?: IYapeTransaction[];
}

export interface ITransactionFilters {
  per_page: number;
  page: number;
  year?: number | null;
  month?: number | null;
  type?: string | null;
  amount?: string | null;
  search?: string | null;
  category?: number | null;
  recurring?: boolean;
  weekend?: boolean;
  workday?: boolean;
}

export interface ITransactionUpdateDTO {
  category_id?: number | null;
  name?: string;
  transaction_id?: number;
  source_type?: string;
  month?: number;
  year?: number;
  reason?: string;
  tag_id?: number | null;
  is_frequent?: boolean;
  amount?: number | null;
  date_operation?: string;
  type_transaction?: string;
  detail_id?: number | null;
  detail_description?: string | null;
}

export interface IPaginatedResponse<T> {
  data: T[];
  current_page: number;
  last_page: number;
  per_page: number;
  total: number;
}

export interface IFilterDashboard {
  filterDate: { year: number; month: number; };
  type: number | null;
  amount: string | number | null;
  search: string | null;
  category: string | number | null;
  recurring: boolean;
  weekend: boolean;
  workday: boolean;
}
