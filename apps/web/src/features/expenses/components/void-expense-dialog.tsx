import type { Expense } from '@kelolakios/shared';
import { VoidForm } from '@/components/void-form';
import { formatRupiah } from '@/lib/format';
import { useVoidExpense } from '../hooks/use-expenses';

export function VoidExpenseDialog({
  expense,
  onClose,
}: {
  expense: Expense;
  onClose: () => void;
}) {
  const save = useVoidExpense();

  return (
    <VoidForm
      title="Batalkan pengeluaran"
      action="Batalkan pengeluaran"
      isPending={save.isPending}
      error={save.error}
      onSubmit={(input) =>
        save.mutate({ expense, ...input }, { onSuccess: onClose })
      }
      onClose={onClose}
    >
      {expense.description}, {formatRupiah(expense.amount)}.
      {expense.fromDrawer &&
        ' Uangnya kembali ke sesi kas yang sedang terbuka.'}
      {expense.isPurchase && ' Stok yang masuk juga dikurangi lagi.'}
    </VoidForm>
  );
}
