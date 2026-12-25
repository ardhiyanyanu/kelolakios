import { randomUUID } from 'node:crypto';
import {
  type CreateExpenseCategory,
  type CreateExpense,
  type DayRange,
  type Expense,
  type ExpenseCategory,
  shopToday,
  type VoidInput,
} from '@kelolakios/shared';
import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { type Transaction, TransactionRunner } from '../../db/transaction.js';
import { CashSessionService } from '../cash-session/cash-session.service.js';
import { ExpensesRepository } from './expenses.repository.js';

type StoredExpense = NonNullable<
  Awaited<ReturnType<ExpensesRepository['findById']>>
>;

/** What a Tenant starts with. The Owner can change the list. */
const PURCHASES = 'Belanja stok';
const STARTER_CATEGORIES = [
  PURCHASES,
  'Tinta & toner',
  'Listrik & internet',
  'Sewa',
  'Gaji',
  'Perawatan mesin',
  'Lain-lain',
];

/** Adds the username of whoever sent the request. */
type Entered<T> = T & { enteredBy: string };

@Injectable()
export class ExpensesService {
  constructor(
    private readonly repository: ExpensesRepository,
    private readonly cashSession: CashSessionService,
    private readonly transactions: TransactionRunner,
  ) {}

  /** Includes retired categories. The first call makes the starter list. */
  async listCategories(
    tenantId: string,
    tx?: Transaction,
  ): Promise<ExpenseCategory[]> {
    const found = await this.repository.listCategories(tenantId, tx);
    if (found.length > 0) {
      return found;
    }
    await this.repository.insertCategories(
      tenantId,
      STARTER_CATEGORIES.map((name) => ({
        id: randomUUID(),
        name,
        retired: false,
        forPurchases: name === PURCHASES,
      })),
      tx,
    );
    return this.repository.listCategories(tenantId, tx);
  }

  async createCategory(
    tenantId: string,
    input: CreateExpenseCategory,
  ): Promise<ExpenseCategory> {
    // Otherwise a first category of their own would replace the starter list.
    await this.listCategories(tenantId);
    await this.repository.insertCategories(tenantId, [
      { ...input, forPurchases: false },
    ]);
    const saved = await this.findCategory(tenantId, input.id);
    if (!saved) {
      throw new ConflictException('Nama kategori sudah dipakai.');
    }
    return saved;
  }

  async updateCategory(
    tenantId: string,
    input: CreateExpenseCategory,
  ): Promise<ExpenseCategory> {
    const category = await this.findCategory(tenantId, input.id);
    if (!category) {
      throw new NotFoundException('Kategori tidak ditemukan.');
    }
    if (category.forPurchases && input.retired) {
      throw new ConflictException(
        'Kategori ini dipakai untuk pembelian stok dan tidak bisa dihentikan.',
      );
    }
    if (await this.repository.nameIsTaken(tenantId, input.name, input.id)) {
      throw new ConflictException('Nama kategori sudah dipakai.');
    }
    await this.repository.updateCategory(tenantId, input);
    return { ...category, ...input };
  }

  async listInRange(tenantId: string, range: DayRange): Promise<Expense[]> {
    const rows = await this.repository.listInRange(tenantId, range);
    return rows.map(toExpense);
  }

  async get(tx: Transaction, tenantId: string, id: string): Promise<Expense> {
    return toExpense(await this.find(tx, tenantId, id));
  }

  /** An Expense that is not a stock purchase. */
  create(
    tenantId: string,
    input: CreateExpense,
    enteredBy: string,
  ): Promise<Expense> {
    return this.transactions.run(async (tx) => {
      const category = (await this.listCategories(tenantId, tx)).find(
        ({ id }) => id === input.categoryId,
      );
      if (!category || category.retired) {
        throw new NotFoundException('Kategori tidak ditemukan.');
      }
      if (category.forPurchases) {
        throw new BadRequestException(
          'Pembelian stok dicatat lewat Terima barang di menu Stok.',
        );
      }
      await this.pay(tx, tenantId, { ...input, enteredBy });
      return this.get(tx, tenantId, input.id);
    });
  }

  /** `false`: this purchase was recorded before. */
  async createPurchase(
    tx: Transaction,
    tenantId: string,
    purchase: Entered<
      Pick<CreateExpense, 'id' | 'description' | 'amount' | 'fromDrawer'>
    >,
  ): Promise<boolean> {
    const categories = await this.listCategories(tenantId, tx);
    return this.pay(tx, tenantId, {
      ...purchase,
      categoryId: categories.find((c) => c.forPurchases)!.id,
      day: shopToday(),
      machineId: null,
    });
  }

  void(
    tenantId: string,
    id: string,
    input: VoidInput,
    enteredBy: string,
  ): Promise<Expense> {
    return this.transactions.run(async (tx) => {
      const { category } = await this.find(tx, tenantId, id);
      if (category.forPurchases) {
        throw new ConflictException(
          'Pembelian stok dibatalkan bersama stoknya.',
        );
      }
      await this.takeBack(tx, tenantId, id, { ...input, enteredBy });
      return this.get(tx, tenantId, id);
    });
  }

  /** `false`: this Void was recorded before. */
  async voidPurchase(
    tx: Transaction,
    tenantId: string,
    id: string,
    input: Entered<VoidInput>,
  ): Promise<boolean> {
    const { category } = await this.find(tx, tenantId, id);
    if (!category.forPurchases) {
      throw new NotFoundException('Pembelian tidak ditemukan.');
    }
    return this.takeBack(tx, tenantId, id, input);
  }

  /** By day and category. A Void is negative, on the day of the Void. */
  async totalsByDay(
    tenantId: string,
    range: DayRange,
  ): Promise<{ day: string; category: string; amount: number }[]> {
    const paid = await this.repository.paidByDay(tenantId, range);
    const voided = await this.repository.voidedByDay(tenantId, range);
    return [
      ...paid,
      ...voided.map((row) => ({ ...row, amount: -row.amount })),
    ];
  }

  /** What was paid for each machine, by day. Without what was voided. */
  machineTotals(tenantId: string, range: DayRange) {
    return this.repository.machineTotals(tenantId, range);
  }

  private async pay(
    tx: Transaction,
    tenantId: string,
    { fromDrawer, ...expense }: Entered<CreateExpense>,
  ): Promise<boolean> {
    // A repeated request is answered even when no session is open any more.
    const before = await this.repository.findById(tx, tenantId, expense.id);
    if (before) {
      return sentAgain(before, expense);
    }
    const today = shopToday();
    if (expense.day > today) {
      throw new BadRequestException('Tanggal tidak boleh setelah hari ini.');
    }
    const cashSessionId = fromDrawer
      ? await this.cashSession.lockOpen(tx, tenantId)
      : null;
    const answer = await this.repository.insert(tx, tenantId, {
      ...expense,
      // Cash can only leave the drawer now.
      day: fromDrawer ? today : expense.day,
      cashSessionId,
    });
    if (answer === 'no-machine') {
      throw new NotFoundException('Mesin tidak ditemukan.');
    }
    if (answer === 'id-exists') {
      // The same request, sent twice at once, was saved while this one waited.
      const saved = await this.repository.findById(tx, tenantId, expense.id);
      if (!saved) {
        throw new ConflictException('ID sudah dipakai.');
      }
      return sentAgain(saved, expense);
    }
    if (cashSessionId) {
      await this.cashSession.addEntry(tx, tenantId, {
        id: expense.id,
        cashSessionId,
        kind: 'expense',
        amount: -expense.amount,
        note: expense.description,
        enteredBy: expense.enteredBy,
      });
    }
    return true;
  }

  /** Money from the drawer goes back to the session that is open now. */
  private async takeBack(
    tx: Transaction,
    tenantId: string,
    expenseId: string,
    input: Entered<VoidInput>,
  ): Promise<boolean> {
    const before = await this.find(tx, tenantId, expenseId);
    if (before.void?.id === input.id) {
      return false;
    }
    const cashSessionId = before.expense.cashSessionId
      ? await this.cashSession.lockOpen(tx, tenantId)
      : null;
    const isNew = await this.repository.insertVoid(tx, tenantId, {
      ...input,
      expenseId,
      cashSessionId,
      day: shopToday(),
    });
    if (!isNew) {
      const now = await this.find(tx, tenantId, expenseId);
      if (now.void?.id === input.id) {
        return false;
      }
      throw new ConflictException('Pengeluaran ini sudah dibatalkan.');
    }
    if (cashSessionId) {
      await this.cashSession.addEntry(tx, tenantId, {
        id: input.id,
        cashSessionId,
        kind: 'expense-void',
        amount: before.expense.amount,
        note: input.reason,
        enteredBy: input.enteredBy,
      });
    }
    return true;
  }

  private async find(tx: Transaction, tenantId: string, id: string) {
    const expense = await this.repository.findById(tx, tenantId, id);
    if (!expense) {
      throw new NotFoundException('Pengeluaran tidak ditemukan.');
    }
    return expense;
  }

  private async findCategory(tenantId: string, id: string) {
    const categories = await this.listCategories(tenantId);
    return categories.find((category) => category.id === id);
  }
}

/** Accepts a repeated request, but never hides that its content differs. */
function sentAgain(
  { expense }: StoredExpense,
  sent: Omit<CreateExpense, 'fromDrawer'>,
): false {
  if (
    expense.amount !== sent.amount ||
    expense.categoryId !== sent.categoryId ||
    expense.machineId !== sent.machineId ||
    expense.description !== sent.description
  ) {
    throw new ConflictException(
      'Pengeluaran ini sudah tersimpan dengan isi yang berbeda. Periksa daftar pengeluaran.',
    );
  }
  return false;
}

function toExpense(stored: StoredExpense): Expense {
  const { expense, category } = stored;
  return {
    id: expense.id,
    categoryId: expense.categoryId,
    categoryName: category.name,
    isPurchase: category.forPurchases,
    description: expense.description,
    amount: expense.amount,
    day: expense.day,
    fromDrawer: expense.cashSessionId !== null,
    machineId: expense.machineId,
    enteredBy: expense.enteredBy,
    createdAt: expense.createdAt.toISOString(),
    void: stored.void && {
      reason: stored.void.reason,
      enteredBy: stored.void.enteredBy,
      createdAt: stored.void.createdAt.toISOString(),
    },
  };
}
