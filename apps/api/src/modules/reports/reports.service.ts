import {
  type DailySales,
  type DailySalesReport,
  type DayRange,
  daysOf,
  daysOfMonths,
  type MachineReport,
  moveMonth,
  type ProfitLoss,
  type ProfitLossDay,
} from '@kelolakios/shared';
import { Injectable } from '@nestjs/common';
import { CashSessionService } from '../cash-session/cash-session.service.js';
import { DesignJobsService } from '../design-jobs/design-jobs.service.js';
import { ExpensesService } from '../expenses/expenses.service.js';
import { MachinesService } from '../machines/machines.service.js';
import { SalesService } from '../sales/sales.service.js';
import { StockService } from '../stock/stock.service.js';
import { materialCost, resultsOf } from './domain/machine-results.js';

/** Reads through the services of other modules, and stores nothing. */
@Injectable()
export class ReportsService {
  constructor(
    private readonly sales: SalesService,
    private readonly designJobs: DesignJobsService,
    private readonly expenses: ExpensesService,
    private readonly cashSession: CashSessionService,
    private readonly stock: StockService,
    private readonly machineList: MachinesService,
  ) {}

  async profitLoss(tenantId: string, range: DayRange): Promise<ProfitLoss> {
    const received = await this.received(tenantId, range);
    const expenses = await this.expenses.totalsByDay(tenantId, range);
    const expensesOn = sumBy(expenses, (row) => row.day);

    const days = daysOf(range).map((day): ProfitLossDay => {
      const { saleCount: _, ...money } = received(day);
      const income =
        money.sales - money.saleVoids + money.jobPayments - money.jobReturns;
      const spent = expensesOn(day);
      return { day, ...money, income, expenses: spent, profit: income - spent };
    });

    const expensesOf = sumBy(expenses, (row) => row.category);
    return {
      days,
      total: totalOf(days),
      expensesByCategory: [...new Set(expenses.map((row) => row.category))]
        .map((category) => ({ category, amount: expensesOf(category) }))
        .toSorted((a, b) => b.amount - a.amount),
    };
  }

  async dailySales(
    tenantId: string,
    range: DayRange,
  ): Promise<DailySalesReport> {
    const received = await this.received(tenantId, range);
    const differences = await this.cashSession.differencesByDay(
      tenantId,
      range,
    );
    const days = daysOf(range).map(
      (day): DailySales => ({
        day,
        ...received(day),
        cashDifference: differences.get(day) ?? null,
      }),
    );
    return { days, total: totalOf(days) };
  }

  /** The result of each machine in a month, and in the three up to it. */
  async machines(tenantId: string, month: string): Promise<MachineReport> {
    const since = moveMonth(month, -2);
    const range = daysOfMonths(since, month);
    const machines = await this.machineList.list(tenantId);
    const readings = new Map(
      await Promise.all(
        machines.map(
          async ({ id }) =>
            [id, await this.machineList.results(tenantId, id)] as const,
        ),
      ),
    );
    const records = {
      machines,
      readings,
      revenue: await this.sales.machineRevenue(tenantId, range),
      materials: await this.sales.machineMaterials(tenantId, range),
      expenses: await this.expenses.machineTotals(tenantId, range),
    };
    const costOf = materialCost(
      await this.stock.materialCosts(tenantId, range.to),
    );
    const ofMonth = resultsOf(records, daysOfMonths(month, month), costOf);
    const ofThreeMonths = resultsOf(records, range, costOf);

    const items = await this.stock.listItems(tenantId);
    return {
      month,
      since,
      ofMonth: ofMonth.results,
      ofThreeMonths: ofThreeMonths.results,
      withoutCost: items
        .filter((item) => ofThreeMonths.withoutCost.has(item.id))
        .map(({ id, name }) => ({ materialId: id, name })),
    };
  }

  /** Cash that came from customers and went back to them, for one day. */
  private async received(tenantId: string, range: DayRange) {
    const sales = await this.sales.totalsByDay(tenantId, range);
    const saleVoids = await this.sales.voidsByDay(tenantId, range);
    const payments = await this.designJobs.paymentsByDay(tenantId, range);
    const returns = await this.designJobs.returnsByDay(tenantId, range);

    const byDay = (rows: { day: string; amount: number }[]) =>
      sumBy(rows, (row) => row.day);
    const salesOn = byDay(sales);
    const saleVoidsOn = byDay(saleVoids);
    const paymentsOn = byDay(payments);
    const returnsOn = byDay(returns);
    const counts = new Map(sales.map((row) => [row.day, row.count]));

    return (day: string) => ({
      saleCount: counts.get(day) ?? 0,
      sales: salesOn(day),
      saleVoids: saleVoidsOn(day),
      jobPayments: paymentsOn(day),
      jobReturns: returnsOn(day),
    });
  }
}

function sumBy<T extends { amount: number }>(
  rows: T[],
  keyOf: (row: T) => string,
): (key: string) => number {
  const sums = new Map<string, number>();
  for (const row of rows) {
    const key = keyOf(row);
    sums.set(key, (sums.get(key) ?? 0) + row.amount);
  }
  return (key) => sums.get(key) ?? 0;
}

/** Adds up every column. A column with only `null` stays `null`. */
function totalOf<T extends { day: string }>(days: T[]): Omit<T, 'day'> {
  const total: Record<string, number | null> = {};
  for (const { day: _, ...values } of days) {
    for (const [key, value] of Object.entries(values) as [
      string,
      number | null,
    ][]) {
      const before = total[key] ?? null;
      total[key] = value === null ? before : (before ?? 0) + value;
    }
  }
  return total as Omit<T, 'day'>;
}
