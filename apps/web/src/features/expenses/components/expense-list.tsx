import type { Expense } from '@kelolakios/shared';
import { useState } from 'react';
import { DateRange, thisMonth } from '@/components/date-range';
import { EnteredBy } from '@/components/entered-by';
import { QueryContent } from '@/components/query-content';
import { Button } from '@/components/ui/button';
import { formatDateTime, formatDay, formatRupiah } from '@/lib/format';
import { cn } from '@/lib/utils';
import { useCategories, useExpenses } from '../hooks/use-expenses';
import { ExpenseForm } from './expense-form';
import { VoidExpenseDialog } from './void-expense-dialog';

/** Expenses by day, with stock purchases. */
export function ExpenseList() {
  const [range, setRange] = useState(thisMonth);
  const [isAdding, setIsAdding] = useState(false);
  const [voiding, setVoiding] = useState<Expense>();
  const categories = useCategories();

  return (
    <>
      <Button
        className="h-11 self-start"
        disabled={!categories.data}
        onClick={() => setIsAdding(true)}
      >
        Catat pengeluaran
      </Button>
      <DateRange value={range} onChange={setRange} />
      <QueryContent query={useExpenses(range)}>
        {(expenses) =>
          expenses.length === 0 ? (
            <p className="text-muted-foreground">
              Belum ada pengeluaran pada tanggal ini.
            </p>
          ) : (
            <>
              <p>
                Total{' '}
                <strong>
                  {formatRupiah(
                    expenses.reduce(
                      (sum, expense) => sum + (expense.void ? 0 : expense.amount),
                      0,
                    ),
                  )}
                </strong>
                , tanpa yang dibatalkan.
              </p>
              {[...Map.groupBy(expenses, (expense) => expense.day)].map(
                ([day, ofDay]) => (
                  <section key={day}>
                    <h2 className="mb-1 font-medium">{formatDay(day)}</h2>
                    <ul className="divide-y rounded-xl border">
                      {ofDay.map((expense) => (
                        <Item
                          key={expense.id}
                          expense={expense}
                          onVoid={() => setVoiding(expense)}
                        />
                      ))}
                    </ul>
                  </section>
                ),
              )}
            </>
          )
        }
      </QueryContent>
      {isAdding && categories.data && (
        <ExpenseForm
          categories={categories.data}
          onClose={() => setIsAdding(false)}
        />
      )}
      {voiding && (
        <VoidExpenseDialog
          expense={voiding}
          onClose={() => setVoiding(undefined)}
        />
      )}
    </>
  );
}

function Item({ expense, onVoid }: { expense: Expense; onVoid: () => void }) {
  return (
    <li className="flex items-center gap-3 p-3">
      <div className="min-w-0 flex-1 break-words">
        <p className="font-medium">{expense.description}</p>
        <p className="text-sm text-muted-foreground">
          {expense.categoryName}
          {expense.fromDrawer ? ' · dari laci' : ' · bukan dari laci'}
          <EnteredBy username={expense.enteredBy} />
        </p>
        {expense.void && (
          <p className="text-sm text-destructive">
            Dibatalkan {formatDateTime(expense.void.createdAt)}
            <EnteredBy username={expense.void.enteredBy} />: {expense.void.reason}
          </p>
        )}
      </div>
      <strong
        className={cn('tabular-nums', expense.void && 'line-through')}
      >
        {formatRupiah(expense.amount)}
      </strong>
      {!expense.void && (
        <Button
          variant="outline"
          className="h-11"
          aria-label={`Batalkan ${expense.description}`}
          onClick={onVoid}
        >
          Batalkan
        </Button>
      )}
    </li>
  );
}
