import type { CashSession } from '@kelolakios/shared';
import { useState } from 'react';
import { QueryContent } from '@/components/query-content';
import { StartSession, useCurrentCashSession } from '@/features/cash-session';
import { usePriceList } from '@/features/price-list';
import { Counter } from '../components/counter';

/** Selling needs an open Cash Session, so the counter starts with opening one. */
export function CounterPage() {
  const [justClosed, setJustClosed] = useState<CashSession>();
  const priceList = usePriceList();

  return (
    <QueryContent query={useCurrentCashSession()}>
      {({ session, entries }) =>
        session ? (
          <QueryContent query={priceList}>
            {(loaded) => (
              <Counter
                priceList={loaded}
                session={session}
                entries={entries}
                onClosed={setJustClosed}
              />
            )}
          </QueryContent>
        ) : (
          <StartSession justClosed={justClosed} />
        )
      }
    </QueryContent>
  );
}
