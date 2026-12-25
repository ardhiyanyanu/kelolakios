import type { Machine, MeterReading } from '@kelolakios/shared';
import { useState } from 'react';
import { Detail, Details } from '@/components/details';
import { ErrorText, QueryContent } from '@/components/query-content';
import { Button } from '@/components/ui/button';
import { VoidForm } from '@/components/void-form';
import { useStock } from '@/features/stock';
import { useAccess } from '@/lib/access';
import {
  useReadings,
  useSaveMachine,
  useVoidReading,
} from '../hooks/use-machines';
import { MachineForm } from './machine-form';
import { ReadingForm } from './reading-form';
import { ReadingItem } from './reading-item';
import { WasteForm } from './waste-form';

type Opened =
  | { as: 'edit' }
  | { as: 'void' | 'waste'; reading: MeterReading };

/** One machine with its Meter Readings. */
export function MachinePanel({ machine }: { machine: Machine }) {
  const [opened, setOpened] = useState<Opened>();
  const close = () => setOpened(undefined);
  const can = useAccess();
  const canChange = can('machines', 'write');
  const canRead = can('meter-readings', 'write');
  const save = useSaveMachine(false);
  const material = useStock().data?.find(
    (item) => item.id === machine.materialId,
  );

  return (
    <>
      <Details>
        <Detail label="Penghitung">
          {machine.counting === 'total' ? 'Satu total' : 'Hitam putih dan warna'}
        </Detail>
        <Detail label="Kertas biasa">{material?.name ?? '…'}</Detail>
      </Details>
      {canChange && (
        <div className="flex flex-wrap gap-2">
          <Button
            variant="outline"
            className="h-11"
            aria-label={`Ubah ${machine.name}`}
            onClick={() => setOpened({ as: 'edit' })}
          >
            Ubah
          </Button>
          <Button
            variant="outline"
            className="h-11"
            disabled={save.isPending}
            onClick={() => save.mutate({ ...machine, retired: !machine.retired })}
          >
            {machine.retired ? 'Pakai lagi' : 'Berhenti pakai'}
          </Button>
        </div>
      )}
      <ErrorText error={save.error} />
      <QueryContent query={useReadings(machine.id)}>
        {(readings) => (
          <>
            {canRead && !machine.retired && (
              <section aria-label="Catat angka">
                <h3 className="mb-2 font-bold">Catat angka sekarang</h3>
                <ReadingForm
                  // Starts again after each reading.
                  key={readings.length}
                  machine={machine}
                  last={readings.find((reading) => !reading.void)}
                />
              </section>
            )}
            <section aria-label="Riwayat angka">
              <h3 className="font-bold">Riwayat angka</h3>
              {readings.length === 0 ? (
                <p className="text-muted-foreground">
                  Belum ada. Catat angkanya seminggu sekali dan pada hari
                  terakhir setiap bulan.
                </p>
              ) : (
                <ul className="divide-y">
                  {readings.map((reading) => (
                    <ReadingItem
                      key={reading.id}
                      reading={reading}
                      canVoid={canRead}
                      canConfirm={canChange}
                      onVoid={() => setOpened({ as: 'void', reading })}
                      onWaste={() => setOpened({ as: 'waste', reading })}
                    />
                  ))}
                </ul>
              )}
            </section>
          </>
        )}
      </QueryContent>
      {opened?.as === 'edit' && (
        <MachineForm machine={machine} onClose={close} />
      )}
      {opened?.as === 'waste' && opened.reading.use && (
        <WasteForm
          machine={machine}
          reading={opened.reading}
          use={opened.reading.use}
          onClose={close}
        />
      )}
      {opened?.as === 'void' && (
        <VoidReadingDialog
          machine={machine}
          reading={opened.reading}
          onClose={close}
        />
      )}
    </>
  );
}

function VoidReadingDialog({
  machine,
  reading,
  onClose,
}: {
  machine: Machine;
  reading: MeterReading;
  onClose: () => void;
}) {
  const save = useVoidReading();
  return (
    <VoidForm
      title="Batalkan angka penghitung"
      action="Batalkan angka"
      isPending={save.isPending}
      error={save.error}
      onSubmit={(input) =>
        save.mutate(
          { machineId: machine.id, readingId: reading.id, ...input },
          { onSuccess: onClose },
        )
      }
      onClose={onClose}
    >
      Catat lagi angka yang benar sesudah ini. Kertas terbuang yang dihitung
      dari angka ini kembali ke stok dan harus dikonfirmasi lagi.
    </VoidForm>
  );
}
