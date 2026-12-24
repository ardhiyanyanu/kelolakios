import { useState } from 'react';
import { TabBar } from '@/components/tab-bar';
import { FinishedJobs } from '../components/finished-jobs';
import { Settings } from '../components/settings-form';
import { UnfinishedJobs } from '../components/unfinished-jobs';

const TABS = [
  { id: 'unfinished', label: 'Belum selesai' },
  { id: 'finished', label: 'Selesai' },
  { id: 'settings', label: 'Pengaturan' },
] as const;

export function DesignJobsPage() {
  const [tab, setTab] = useState<(typeof TABS)[number]['id']>('unfinished');

  return (
    <div className="flex max-w-4xl flex-col gap-4">
      <h1 className="text-2xl font-bold">Pesanan Desain</h1>
      <TabBar
        label="Bagian pesanan desain"
        tabs={TABS}
        value={tab}
        onChange={setTab}
      />
      {tab === 'unfinished' && <UnfinishedJobs />}
      {tab === 'finished' && <FinishedJobs />}
      {tab === 'settings' && <Settings />}
    </div>
  );
}
