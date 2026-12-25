import { useState } from 'react';
import { TabBar } from '@/components/tab-bar';
import { DailySalesReport } from '../components/daily-sales-report';
import { MachineReport } from '../components/machine-report';
import { ProfitLossReport } from '../components/profit-loss-report';
import { StockReport } from '../components/stock-report';
import { UnfinishedJobsReport } from '../components/unfinished-jobs-report';

const TABS = [
  { id: 'profit-loss', label: 'Laba rugi' },
  { id: 'daily-sales', label: 'Penjualan harian' },
  { id: 'design-jobs', label: 'Pesanan desain' },
  { id: 'stock', label: 'Stok' },
  { id: 'machines', label: 'Mesin' },
] as const;

export function ReportsPage() {
  const [tab, setTab] = useState<(typeof TABS)[number]['id']>('profit-loss');

  return (
    <div className="flex max-w-6xl flex-col gap-4">
      <h1 className="text-2xl font-bold">Laporan</h1>
      <TabBar label="Jenis laporan" tabs={TABS} value={tab} onChange={setTab} />
      {tab === 'profit-loss' && <ProfitLossReport />}
      {tab === 'daily-sales' && <DailySalesReport />}
      {tab === 'design-jobs' && <UnfinishedJobsReport />}
      {tab === 'stock' && <StockReport />}
      {tab === 'machines' && <MachineReport />}
    </div>
  );
}
