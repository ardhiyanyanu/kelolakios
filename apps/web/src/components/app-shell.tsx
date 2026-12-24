import {
  type LucideIcon,
  MenuIcon,
  PanelLeftCloseIcon,
  PanelLeftOpenIcon,
} from 'lucide-react';
import { type ReactNode, useState } from 'react';
import { NavLink, useLocation } from 'react-router';
import { Button } from '@/components/ui/button';
import {
  Sheet,
  SheetContent,
  SheetTitle,
  SheetTrigger,
} from '@/components/ui/sheet';
import { useStoredState } from '@/lib/use-stored-state';
import { cn } from '@/lib/utils';

export interface MenuItem {
  label: string;
  path: string;
  icon: LucideIcon;
}

export interface MenuGroup {
  /** Shown under the line that separates the group from the one above. */
  label?: string;
  items: MenuItem[];
}

const isBoolean = (value: unknown): value is boolean =>
  typeof value === 'boolean';

interface Props {
  title: string;
  groups: MenuGroup[];
  /** Shown at the top of every screen. */
  status: ReactNode;
  /** Shown under the menu, such as the account and the sign-out button. */
  footer: ReactNode;
  children: ReactNode;
}

/** The menu on the left on a PC, where it can shrink to icons, and behind a menu button on a phone. */
export function AppShell({ title, groups, status, footer, children }: Props) {
  const { pathname } = useLocation();
  // The page on which the menu was opened. Going to another page closes it.
  const [openedOn, setOpenedOn] = useState<string>();

  const [isSmall, setIsSmall] = useStoredState(
    'menu-is-small',
    false,
    isBoolean,
  );

  const menu = (iconsOnly: boolean) => (
    <>
      <nav aria-label="Menu utama" className="flex flex-col gap-1 p-2">
        {groups.map((group, index) => (
          <div
            key={group.label ?? index}
            role="group"
            aria-label={group.label}
            className={cn(
              'flex flex-col gap-1',
              index > 0 && 'mt-1 border-t pt-2',
            )}
          >
            {group.label && !iconsOnly && (
              <p
                aria-hidden
                className="px-3 text-xs font-semibold text-muted-foreground"
              >
                {group.label}
              </p>
            )}
            {group.items.map((item) => (
              <NavLink
                key={item.path}
                to={item.path}
                end
                title={iconsOnly ? item.label : undefined}
                onClick={() => setOpenedOn(undefined)}
                className={({ isActive }) =>
                  cn(
                    'flex min-h-11 items-center gap-3 rounded-lg px-3 font-medium',
                    isActive
                      ? 'bg-primary text-primary-foreground'
                      : 'hover:bg-muted',
                  )
                }
              >
                <item.icon aria-hidden className="size-5 shrink-0" />
                <span className={cn(iconsOnly && 'sr-only')}>{item.label}</span>
              </NavLink>
            ))}
          </div>
        ))}
      </nav>
      {!iconsOnly && <div className="mt-auto border-t p-3">{footer}</div>}
    </>
  );

  return (
    <div className="flex min-h-svh flex-col md:flex-row">
      <aside
        className={cn(
          'sticky top-0 hidden h-svh shrink-0 flex-col overflow-y-auto border-r bg-sidebar md:flex',
          isSmall ? 'w-16' : 'w-52',
        )}
      >
        <div className="flex items-center justify-between p-2">
          {!isSmall && (
            <p className="pl-2 text-lg font-bold text-primary">{title}</p>
          )}
          <Button
            variant="ghost"
            className="size-11"
            aria-label={isSmall ? 'Lebarkan menu' : 'Kecilkan menu'}
            title={isSmall ? 'Lebarkan menu' : 'Kecilkan menu'}
            onClick={() => setIsSmall(!isSmall)}
          >
            {isSmall ? <PanelLeftOpenIcon /> : <PanelLeftCloseIcon />}
          </Button>
        </div>
        {menu(isSmall)}
      </aside>

      <header className="flex items-center gap-2 border-b p-2 md:hidden">
        <Sheet
          open={openedOn === pathname}
          onOpenChange={(open) => setOpenedOn(open ? pathname : undefined)}
        >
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
            {menu(false)}
          </SheetContent>
        </Sheet>
        <p className="flex-1 text-lg font-bold text-primary">{title}</p>
        {status}
      </header>

      <div className="min-w-0 flex-1">
        <div className="hidden min-h-12 items-center justify-end border-b px-4 py-2 md:flex">
          {status}
        </div>
        <main className="p-4">{children}</main>
      </div>
    </div>
  );
}
