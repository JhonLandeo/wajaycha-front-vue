export type RecurringCadence = "weekly" | "monthly" | "annual";

export interface IRecurringCharge {
  merchant: string;
  cadence: RecurringCadence;
  cadence_label: string;
  amount: number;
  average_amount: number;
  occurrences: number;
  last_charged_on: string;
  next_expected_on: string;
  monthly_equivalent: number;
  annual_equivalent: number;
}

export interface IRecurringChargeReport {
  window_months: number;
  count: number;
  monthly_total: number;
  annual_total: number;
  charges: IRecurringCharge[];
}
