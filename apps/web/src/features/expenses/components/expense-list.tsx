import type { Expense } from '@kelolakios/shared';
import { PackageIcon, WalletIcon } from 'lucide-react';
import { useState } from 'react';
import { DateRange, thisMonth } from '@/components/date-range';
import { Detail, Details } from '@/components/details';
import { EnteredBy } from '@/components/entered-by';
import { ListRow, RowList } from '@/components/list-row';
import { QueryContent } from '@/components/query-content';
import { SplitView } from '@/components/split-view';
import { StatusLabel } from '@/components/status-label';
import { SummaryCard, SummaryCards } from '@/components/summary-card';
import { Button } from '@/components/ui/button';
import { useMachines } from '@/features/machines';
import { formatDateTime, formatDay, formatRupiah } from '@/lib/format';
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
            <Expenses expenses={expenses} onVoid={setVoiding} />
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

function Expenses({
  expenses,
  onVoid,
}: {
  expenses: Expense[];
  onVoid: (expense: Expense) => void;
}) {
  const [openId, setOpenId] = useState<string>();
  const open = expenses.find((expense) => expense.id === openId);
  const machines = useMachines().data ?? [];
  const machineOf = ({ machineId }: Expense) =>
    machines.find((machine) => machine.id === machineId)?.name;
  const totalOf = (list: Expense[]) =>
    formatRupiah(
      list.reduce((sum, { amount, ...e }) => sum + (e.void ? 0 : amount), 0),
    );

  return (
    <>
      <SummaryCards>
        <SummaryCard label="Total" tone="red">
          {totalOf(expenses)}
        </SummaryCard>
        <SummaryCard label="Belanja stok" tone="blue">
          {totalOf(expenses.filter((expense) => expense.isPurchase))}
        </SummaryCard>
        <SummaryCard label="Dari laci" tone="green">
          {totalOf(expenses.filter((expense) => expense.fromDrawer))}
        </SummaryCard>
      </SummaryCards>
      <SplitView
        panel={
          open && {
            id: open.id,
            title: open.description,
            content: (
              <ExpenseDetails
                expense={open}
                machine={machineOf(open)}
                onVoid={() => onVoid(open)}
              />
            ),
          }
        }
        onClose={() => setOpenId(undefined)}
      >
        {[...Map.groupBy(expenses, (expense) => expense.day)].map(
          ([day, ofDay]) => (
            <section key={day}>
              <h2 className="mb-1 font-medium">{formatDay(day)}</h2>
              <RowList>
                {ofDay.map((expense) => (
                  <ListRow
                    key={expense.id}
                    icon={expense.isPurchase ? PackageIcon : WalletIcon}
                    tone={expense.isPurchase ? 'blue' : 'orange'}
                    title={expense.description}
                    detail={[expense.categoryName, machineOf(expense)]
                      .filter(Boolean)
                      .join(' · ')}
                    status={
                      expense.void ? (
                        <StatusLabel tone="red">Dibatalkan</StatusLabel>
                      ) : (
                        expense.fromDrawer && (
                          <StatusLabel tone="green">Dari laci</StatusLabel>
                        )
                      )
                    }
                    value={formatRupiah(expense.amount)}
                    faded={expense.void !== null}
                    chosen={expense.id === openId}
                    onOpen={() => setOpenId(expense.id)}
                  />
                ))}
              </RowList>
            </section>
          ),
        )}
      </SplitView>
    </>
  );
}

function ExpenseDetails({
  expense,
  machine,
  onVoid,
}: {
  expense: Expense;
  machine: string | undefined;
  onVoid: () => void;
}) {
  return (
    <>
      <Details>
        <Detail label="Jumlah">
          <strong className="text-xl">{formatRupiah(expense.amount)}</strong>
        </Detail>
        <Detail label="Kategori">{expense.categoryName}</Detail>
        {machine && <Detail label="Mesin">{machine}</Detail>}
        <Detail label="Dibayar dari">
          {expense.fromDrawer ? 'Laci kasir' : 'Bukan dari laci'}
        </Detail>
        <Detail label="Tanggal">{formatDay(expense.day)}</Detail>
        {expense.enteredBy && (
          <Detail label="Dicatat oleh">{expense.enteredBy}</Detail>
        )}
      </Details>
      {expense.void ? (
        <p className="break-words text-destructive">
          Dibatalkan {formatDateTime(expense.void.createdAt)}
          <EnteredBy username={expense.void.enteredBy} />: {expense.void.reason}
        </p>
      ) : (
        <Button
          variant="outline"
          className="h-11 text-destructive"
          aria-label={`Batalkan ${expense.description}`}
          onClick={onVoid}
        >
          Batalkan
        </Button>
      )}
    </>
  );
}
