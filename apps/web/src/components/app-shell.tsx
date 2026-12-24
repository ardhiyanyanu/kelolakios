import { MenuIcon } from 'lucide-react';
import { type ReactNode, useState } from 'react';
import { NavLink } from 'react-router';
import { Button } from '@/components/ui/button';
import {
  Sheet,
  SheetContent,
  SheetTitle,
  SheetTrigger,
} from '@/components/ui/sheet';
import { cn } from '@/lib/utils';

export interface MenuItem {
  label: string;
  path: string;
}

interface Props {
  title: string;
  items: MenuItem[];
  /** Shown under the menu, such as the account and the sign-out button. */
  footer: ReactNode;
  children: ReactNode;
}

/** The menu on the left on a PC, and behind a menu button on a phone. */
export function AppShell({ title, items, footer, children }: Props) {
  const [open, setOpen] = useState(false);

  const menu = (
    <>
      <nav aria-label="Menu utama" className="flex flex-col gap-1 p-2">
        {items.map((item) => (
          <NavLink
            key={item.path}
            to={item.path}
            end
            onClick={() => setOpen(false)}
            className={({ isActive }) =>
              cn(
                'flex min-h-11 items-center rounded-lg px-3 font-medium',
                isActive
                  ? 'bg-primary text-primary-foreground'
                  : 'hover:bg-muted',
              )
            }
          >
            {item.label}
          </NavLink>
        ))}
      </nav>
      <div className="mt-auto border-t p-3">{footer}</div>
    </>
  );

  return (
    <div className="flex min-h-svh flex-col md:flex-row">
      <aside className="hidden w-52 shrink-0 flex-col border-r bg-sidebar md:flex">
        <p className="p-4 text-lg font-bold text-primary">{title}</p>
        {menu}
      </aside>

      <header className="flex items-center gap-2 border-b p-2 md:hidden">
        <Sheet open={open} onOpenChange={setOpen}>
          <SheetTrigger
            render={<Button variant="ghost" className="size-11" />}
            aria-label="Buka menu"
          >
            <MenuIcon />
          </SheetTrigger>
          <SheetContent side="left" className="gap-0">
            <SheetTitle className="p-4 text-lg font-bold text-primary">
              {title}
            </SheetTitle>
            {menu}
          </SheetContent>
        </Sheet>
        <p className="text-lg font-bold text-primary">{title}</p>
      </header>

      <main className="min-w-0 flex-1 p-4">{children}</main>
    </div>
  );
}
