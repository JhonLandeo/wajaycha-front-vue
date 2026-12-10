export interface IRecapArchetype {
  key: string;
  emoji: string;
  title: string;
  reason: string;
  share: number;
  amount: number;
}

export interface IRecapTotals {
  income: number;
  consumption: number;
  result: number;
  savings_rate: number | null;
  savings: number;
  debt: number;
  transfers: number;
  movements: number;
  months_active: number;
  avg_monthly_consumption: number;
}

export interface IRecapCategory {
  id: number;
  name: string;
  amount: number;
  share: number;
}

export interface IRecapDriver {
  name: string;
  current: number;
  previous: number;
  delta: number;
}

export interface IRecapFixedFlexible {
  fixed: number;
  flexible: number;
  fixed_share: number;
  flexible_share: number;
}

export interface IRecapPrevious {
  year: number;
  income: number;
  consumption: number;
  result: number;
  savings_rate: number | null;
  income_delta_pct: number | null;
  consumption_delta_pct: number | null;
  result_delta: number;
  savings_rate_delta: number | null;
}

export interface IRecapYear {
  year: number;
  income: number;
  consumption: number;
  result: number;
  savings_rate: number | null;
  movements: number;
  months_active: number;
  is_current: boolean;
  is_partial: boolean;
}

export interface IRecapRecommendation {
  key: string;
  kind: "fortaleza" | "ajuste" | string;
  title: string;
  reason: string;
  target: string;
  monthly_impact: number | null;
}

export interface IFinancialPlan {
  enough_monthly: number | null;
  savings_target_pct: number;
  giving_cap_pct: number;
  emergency_months: number;
  emergency_fund_balance: number | null;
}

export interface IPlanProgress {
  savings: { target_pct: number; actual_pct: number | null; met: boolean; gap_monthly: number };
  giving: { cap_pct: number; actual_pct: number; over_amount: number; met: boolean };
  enough: { enough_monthly: number; avg_monthly: number; over_monthly: number; met: boolean } | null;
  emergency: {
    months_target: number;
    target: number;
    balance: number | null;
    months_covered: number | null;
    progress_pct: number | null;
    met: boolean;
  };
}

export interface IRecapHeadline {
  key: string;
  emoji: string;
  title: string;
  text: string;
  tone: "bad" | "good" | "neutral" | string;
}

export interface IRecapAnalysisBlock {
  lens: string;
  title: string;
  text: string;
  tone: string;
}

export interface IAnnualRecap {
  year: number;
  in_progress: boolean;
  has_data: boolean;
  headline: IRecapHeadline;
  totals: IRecapTotals;
  previous: IRecapPrevious | null;
  drivers: IRecapDriver[];
  fixed_vs_flexible: IRecapFixedFlexible;
  yearly_comparison: IRecapYear[];
  top_categories: IRecapCategory[];
  analysis: IRecapAnalysisBlock[];
  archetypes: IRecapArchetype[];
  recommendations: IRecapRecommendation[];
  plan: IFinancialPlan;
  plan_progress: IPlanProgress;
  primary: IRecapArchetype | null;
}

export interface IAnnualRecapResponse {
  years: number[];
  recap: IAnnualRecap | null;
}
