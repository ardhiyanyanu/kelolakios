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
