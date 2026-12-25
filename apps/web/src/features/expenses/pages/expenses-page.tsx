import { useState } from 'react';
import { TabBar } from '@/components/tab-bar';
import { CategoryList } from '../components/category-list';
import { ExpenseList } from '../components/expense-list';

const TABS = [
  { id: 'expenses', label: 'Pengeluaran' },
  { id: 'categories', label: 'Kategori' },
] as const;

export function ExpensesPage() {
  const [tab, setTab] = useState<(typeof TABS)[number]['id']>('expenses');

  return (
    <div className="flex max-w-6xl flex-col gap-4">
      <h1 className="text-2xl font-bold">Biaya</h1>
      <TabBar label="Bagian biaya" tabs={TABS} value={tab} onChange={setTab} />
      {tab === 'expenses' ? <ExpenseList /> : <CategoryList />}
    </div>
  );
}
