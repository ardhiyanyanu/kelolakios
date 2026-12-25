import type { CashSession } from '@kelolakios/shared';
import { Link } from 'react-router';
import { Notice } from '@/components/notice';
import { describeDifference } from './difference';
import { OpenSessionForm } from './open-session-form';

/** Shown at the counter while no session is open. */
export function StartSession({ justClosed }: { justClosed?: CashSession }) {
  return (
    <div className="mx-auto flex max-w-sm flex-col gap-4 md:pt-8">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">Kasir</h1>
        <Link
          to="/transaksi"
          className="flex min-h-11 items-center font-medium text-primary"
        >
          Daftar Transaksi
        </Link>
      </div>
      {justClosed?.closed && (
        <Notice tone="blue" role="status">
          Sesi kas ditutup.{' '}
          <strong>{describeDifference(justClosed.closed.difference)}</strong>
        </Notice>
      )}
      <OpenSessionForm />
    </div>
  );
}
