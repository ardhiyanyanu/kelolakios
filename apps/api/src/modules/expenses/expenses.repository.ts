import { Injectable } from '@nestjs/common';
import { InjectDrizzle } from '@nestjs/drizzle';
import {
  and,
  asc,
  desc,
  eq,
  gte,
  isNotNull,
  isNull,
  lte,
  ne,
  type SQL,
  sql,
} from 'drizzle-orm';
import { sumOf } from '../../db/columns.js';
import type { Database } from '../../db/database.js';
import { isUnknownReference } from '../../db/foreign-key.js';
import type { Transaction } from '../../db/transaction.js';
import {
  EXPENSE_MACHINE_KEY,
  expenseCategories,
  expenses,
  expenseVoids,
} from './expenses.schema.js';

type Category = Omit<
  typeof expenseCategories.$inferSelect,
  'tenantId' | 'createdAt'
>;
type NewExpense = Omit<typeof expenses.$inferInsert, 'tenantId' | 'createdAt'>;
type NewVoid = Omit<typeof expenseVoids.$inferInsert, 'tenantId' | 'createdAt'>;
interface Range {
  from: string;
  to: string;
}

@Injectable()
export class ExpensesRepository {
  constructor(@InjectDrizzle() private readonly db: Database) {}

  listCategories(
    tenantId: string,
    tx: Database | Transaction = this.db,
  ): Promise<Category[]> {
    return tx
      .select({
        id: expenseCategories.id,
        name: expenseCategories.name,
        retired: expenseCategories.retired,
        forPurchases: expenseCategories.forPurchases,
      })
      .from(expenseCategories)
      .where(eq(expenseCategories.tenantId, tenantId))
      .orderBy(desc(expenseCategories.forPurchases), asc(expenseCategories.name));
  }

  /** Leaves out those whose ID or name is taken. */
  async insertCategories(
    tenantId: string,
    categories: Category[],
    tx: Database | Transaction = this.db,
  ) {
    await tx
      .insert(expenseCategories)
      .values(categories.map((category) => ({ ...category, tenantId })))
      .onConflictDoNothing();
  }

  async nameIsTaken(tenantId: string, name: string, byOtherThan: string) {
    const found = await this.db
      .select({ id: expenseCategories.id })
      .from(expenseCategories)
      .where(
        and(
          eq(expenseCategories.tenantId, tenantId),
          eq(expenseCategories.name, name),
          ne(expenseCategories.id, byOtherThan),
        ),
      );
    return found.length > 0;
  }

  async updateCategory(
    tenantId: string,
    { id, name, retired }: Pick<Category, 'id' | 'name' | 'retired'>,
  ) {
    await this.db
      .update(expenseCategories)
      .set({ name, retired })
      .where(
        and(
          eq(expenseCategories.tenantId, tenantId),
          eq(expenseCategories.id, id),
        ),
      );
  }

  /** Newest day first. */
  listInRange(tenantId: string, { from, to }: Range) {
    return this.find(
      this.db,
      and(
        eq(expenses.tenantId, tenantId),
        gte(expenses.day, from),
        lte(expenses.day, to),
      ),
    );
  }

  async findById(tx: Transaction, tenantId: string, id: string) {
    const [expense] = await this.find(
      tx,
      and(eq(expenses.tenantId, tenantId), eq(expenses.id, id)),
    );
    return expense;
  }

  /** `no-machine`: this Tenant has no such machine. */
  async insert(
    tx: Transaction,
    tenantId: string,
    expense: NewExpense,
  ): Promise<'saved' | 'id-exists' | 'no-machine'> {
    try {
      const inserted = await tx
        .insert(expenses)
        .values({ ...expense, tenantId })
        .onConflictDoNothing()
        .returning({ id: expenses.id });
      return inserted.length > 0 ? 'saved' : 'id-exists';
    } catch (error) {
      if (isUnknownReference(error, EXPENSE_MACHINE_KEY)) return 'no-machine';
      throw error;
    }
  }

  /** `false`: the Expense is voided already, or the ID exists. */
  async insertVoid(tx: Transaction, tenantId: string, expenseVoid: NewVoid) {
    const inserted = await tx
      .insert(expenseVoids)
      .values({ ...expenseVoid, tenantId })
      .onConflictDoNothing()
      .returning({ id: expenseVoids.id });
    return inserted.length > 0;
  }

  /** What was paid, by day and category. */
  paidByDay(tenantId: string, { from, to }: Range) {
    return this.db
      .select({
        day: expenses.day,
        category: expenseCategories.name,
        amount: sumOf(expenses.amount),
      })
      .from(expenses)
      .innerJoin(
        expenseCategories,
        eq(expenseCategories.id, expenses.categoryId),
      )
      .where(
        and(
          eq(expenses.tenantId, tenantId),
          gte(expenses.day, from),
          lte(expenses.day, to),
        ),
      )
      .groupBy(expenses.day, expenseCategories.name);
  }

  /** What was paid for each machine, by day. Without what was voided. */
  machineTotals(tenantId: string, { from, to }: Range) {
    return this.db
      .select({
        machineId: sql<string>`${expenses.machineId}`,
        day: expenses.day,
        amount: sumOf(expenses.amount),
      })
      .from(expenses)
      .leftJoin(expenseVoids, eq(expenseVoids.expenseId, expenses.id))
      .where(
        and(
          eq(expenses.tenantId, tenantId),
          isNotNull(expenses.machineId),
          gte(expenses.day, from),
          lte(expenses.day, to),
          isNull(expenseVoids.id),
        ),
      )
      .groupBy(expenses.machineId, expenses.day);
  }

  /** What was voided, by the day of the Void and category. */
  voidedByDay(tenantId: string, { from, to }: Range) {
    return this.db
      .select({
        day: expenseVoids.day,
        category: expenseCategories.name,
        amount: sumOf(expenses.amount),
      })
      .from(expenseVoids)
      .innerJoin(expenses, eq(expenses.id, expenseVoids.expenseId))
      .innerJoin(
        expenseCategories,
        eq(expenseCategories.id, expenses.categoryId),
      )
      .where(
        and(
          eq(expenseVoids.tenantId, tenantId),
          gte(expenseVoids.day, from),
          lte(expenseVoids.day, to),
        ),
      )
      .groupBy(expenseVoids.day, expenseCategories.name);
  }

  private find(db: Database | Transaction, where: SQL | undefined) {
    return db
      .select({
        expense: expenses,
        category: {
          name: expenseCategories.name,
          forPurchases: expenseCategories.forPurchases,
        },
        void: expenseVoids,
      })
      .from(expenses)
      .innerJoin(
        expenseCategories,
        eq(expenseCategories.id, expenses.categoryId),
      )
      .leftJoin(expenseVoids, eq(expenseVoids.expenseId, expenses.id))
      .where(where)
      .orderBy(desc(expenses.day), desc(expenses.createdAt));
  }
}
