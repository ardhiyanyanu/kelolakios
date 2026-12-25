import type { Machine } from '@kelolakios/shared';
import { PrinterIcon } from 'lucide-react';
import { useState } from 'react';
import { ListRow, RowList } from '@/components/list-row';
import { SplitView } from '@/components/split-view';
import { StatusLabel } from '@/components/status-label';
import { Button } from '@/components/ui/button';
import { useStock } from '@/features/stock';
import { useAccess } from '@/lib/access';
import { MachineForm } from './machine-form';
import { MachinePanel } from './machine-panel';

export function MachineList({ machines }: { machines: Machine[] }) {
  const [isAdding, setIsAdding] = useState(false);
  const [openId, setOpenId] = useState<string>();
  const canChange = useAccess()('machines', 'write');
  const stock = useStock().data ?? [];
  const open = machines.find((machine) => machine.id === openId);

  return (
    <SplitView
      panel={
        open && {
          id: open.id,
          title: open.name,
          content: <MachinePanel machine={open} />,
        }
      }
      onClose={() => setOpenId(undefined)}
    >
      {canChange && (
        <Button className="h-11 self-start" onClick={() => setIsAdding(true)}>
          Tambah mesin
        </Button>
      )}
      {machines.length === 0 && (
        <p className="text-muted-foreground">Belum ada mesin.</p>
      )}
      <RowList>
        {machines.map((machine) => (
          <ListRow
            key={machine.id}
            icon={PrinterIcon}
            tone={machine.retired ? 'gray' : 'blue'}
            title={machine.name}
            detail={
              stock.find((item) => item.id === machine.materialId)?.name
            }
            status={
              machine.retired && (
                <StatusLabel tone="gray">Tidak dipakai</StatusLabel>
              )
            }
            faded={machine.retired}
            chosen={machine.id === openId}
            onOpen={() => setOpenId(machine.id)}
          />
        ))}
      </RowList>
      {isAdding && <MachineForm onClose={() => setIsAdding(false)} />}
    </SplitView>
  );
}
