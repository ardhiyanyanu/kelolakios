/** Money by the day it moved. A Void counts on the day of the Void. */
export interface ProfitLossDay {
  day: string;
  sales: number;
  saleVoids: number;
  jobPayments: number;
  /** Payments that were voided, and refunds of cancelled jobs. */
  jobReturns: number;
  /** Payments received, less what was given back. */
  income: number;
  /** Less Expenses that were voided. */
  expenses: number;
  profit: number;
}

/** Response of GET /reports/profit-loss. */
export interface ProfitLoss {
  days: ProfitLossDay[];
  total: Omit<ProfitLossDay, 'day'>;
  /** Largest first. Together they are `total.expenses`. */
  expensesByCategory: { category: string; amount: number }[];
}

export interface DailySales {
  day: string;
  /** Sales made on this day, with those that were voided. */
  saleCount: number;
  sales: number;
  saleVoids: number;
  jobPayments: number;
  jobReturns: number;
  /** Of the Cash Sessions opened on this day. `null`: none is closed. */
  cashDifference: number | null;
}

/** Response of GET /reports/daily-sales. */
export interface DailySalesReport {
  days: DailySales[];
  total: Omit<DailySales, 'day'>;
}

/** What a machine earned and cost. Voided records are left out. */
export interface MachineResult {
  machineId: string;
  name: string;
  /** Its share of the Sales, after Discounts. Without Design Jobs. */
  revenue: number;
  /** Material of what was sold. `null`: the cost of some is not known. */
  soldMaterial: number | null;
  /** Confirmed waste. `null`: the cost of some is not known. */
  wastedMaterial: number | null;
  expenses: number;
  /** `null` when a cost is not known. */
  result: number | null;
  /**
   * Between readings, in the month of the later one. `null`: there are no two
   * readings to compare.
   */
  clicks: number | null;
  soldClicks: number | null;
  jobClicks: number | null;
  wasteClicks: number | null;
}

/** Response of GET /reports/machines. */
export interface MachineReport {
  month: string;
  /** The first of the three months that end with `month`. */
  since: string;
  ofMonth: MachineResult[];
  ofThreeMonths: MachineResult[];
  /** Material without a known cost in the three months. */
  withoutCost: { materialId: string; name: string }[];
}
