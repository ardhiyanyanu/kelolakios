import {
  type LucideIcon,
  MenuIcon,
  PanelLeftCloseIcon,
  PanelLeftOpenIcon,
  StoreIcon,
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
import { ToneIcon } from './tone-icon';

export interface MenuItem {
  label: string;
  path: string;
  icon: LucideIcon;
  /** How many things wait there. Not shown when there are none. */
  waiting?: number;
}

export interface MenuGroup {
  /** Shown above the entries of the group. */
  label?: string;
  items: MenuItem[];
}

const isBoolean = (value: unknown): value is boolean =>
  typeof value === 'boolean';

interface Props {
  title: string;
  /** The shop, and what the user is there. Shown above the menu. */
  shop: { name: string; role: string };
  groups: MenuGroup[];
  /** Shown at the top of every screen. */
  status: ReactNode;
  /** Shown under the menu, such as the account and the sign-out button. */
  footer: ReactNode;
  children: ReactNode;
}

/** The menu on the left on a PC, where it can shrink to icons, and behind a menu button on a phone. */
export function AppShell({
  title,
  shop,
  groups,
  status,
  footer,
  children,
}: Props) {
  const { pathname } = useLocation();
  // The page on which the menu was opened. Going to another page closes it.
  const [openedOn, setOpenedOn] = useState<string>();

  const [isSmall, setIsSmall] = useStoredState(
    'menu-is-small',
    false,
    isBoolean,
  );

  const waiting = groups
    .flatMap((group) => group.items)
    .reduce((sum, item) => sum + (item.waiting ?? 0), 0);

  const menu = (iconsOnly: boolean) => (
    <>
      {!iconsOnly && (
        <div className="mx-2 mb-1 flex items-center gap-2 rounded-lg border bg-card p-2">
          <ToneIcon icon={StoreIcon} tone="blue" />
          <p className="min-w-0 leading-tight">
            <span className="block truncate font-medium" title={shop.name}>
              {shop.name}
            </span>
            <span className="text-xs text-muted-foreground">{shop.role}</span>
          </p>
        </div>
      )}
      <nav aria-label="Menu utama" className="flex flex-col gap-0.5 p-2">
        {groups.map((group, index) => (
          <div
            key={group.label ?? index}
            role="group"
            aria-label={group.label}
            className={cn(
              'flex flex-col gap-0.5',
              index > 0 && (iconsOnly ? 'mt-1 border-t pt-1' : 'mt-3'),
            )}
          >
            {group.label && !iconsOnly && (
              <p
                aria-hidden
                className="px-3 pb-1 text-xs font-semibold tracking-wide text-muted-foreground uppercase"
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
                    'flex min-h-11 items-center gap-3 rounded-lg border px-3 font-medium md:min-h-10',
                    isActive
                      ? 'border-border bg-card font-semibold text-primary shadow-xs'
                      : 'border-transparent hover:bg-sidebar-accent',
                  )
                }
              >
                <span className="relative shrink-0">
                  <item.icon aria-hidden className="size-5" />
                  {iconsOnly && !!item.waiting && (
                    <WaitingCount
                      count={item.waiting}
                      className="absolute -top-2 -right-3"
                    />
                  )}
                </span>
                <span className={cn(iconsOnly && 'sr-only')}>{item.label}</span>
                {!iconsOnly && !!item.waiting && (
                  <WaitingCount count={item.waiting} className="ml-auto" />
                )}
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
          isSmall ? 'w-16' : 'w-56',
        )}
      >
        <div className="flex items-center justify-between p-2">
          {!isSmall && (
            <p className="pl-2 text-lg font-bold text-primary">{title}</p>
          )}
          <Button
            variant="ghost"
            className="size-11 hover:bg-sidebar-accent"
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
            render={<Button variant="ghost" className="relative size-11" />}
            aria-label={
              waiting > 0 ? `Buka menu, ${waiting} menunggu` : 'Buka menu'
            }
          >
            <MenuIcon />
            {waiting > 0 && (
              <WaitingCount count={waiting} className="absolute top-0 right-0" />
            )}
          </SheetTrigger>
          <SheetContent
            side="left"
            className="gap-0 overflow-y-auto bg-sidebar"
          >
            <SheetTitle className="p-4 text-lg font-bold text-primary">
              {title}
            </SheetTitle>
            {menu(false)}
          </SheetContent>
        </Sheet>
        <p className="flex-1 truncate text-lg font-bold text-primary">
          {/* No room beside the status on a narrow phone. The menu shows it too. */}
          <span className="max-[30rem]:hidden">{title}</span>
        </p>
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

function WaitingCount({
  count,
  className,
}: {
  count: number;
  className?: string;
}) {
  return (
    <span
      className={cn(
        'min-w-5 rounded-full bg-primary px-1.5 text-center text-xs leading-5 font-semibold text-primary-foreground tabular-nums',
        className,
      )}
    >
      <span aria-hidden>{count}</span>
      <span className="sr-only">{`${count} menunggu`}</span>
    </span>
  );
}
