import { SessionHistory } from '../components/session-history';

export function SessionHistoryPage() {
  return (
    <div className="flex max-w-4xl flex-col gap-4">
      <h1 className="text-2xl font-bold">Riwayat Kas</h1>
      <SessionHistory />
    </div>
  );
}
