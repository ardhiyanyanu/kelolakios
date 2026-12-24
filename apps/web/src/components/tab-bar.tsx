import { Tabs } from '@base-ui/react/tabs';

/**
 * Switches between parts of a screen. Text on a line, so that it does not look
 * like the buttons and inputs below it. The caller shows the chosen part.
 */
export function TabBar<Id extends string>({
  label,
  tabs,
  value,
  onChange,
}: {
  label: string;
  tabs: readonly { id: Id; label: string }[];
  value: Id;
  onChange: (id: Id) => void;
}) {
  return (
    <Tabs.Root
      className="@container"
      value={value}
      onValueChange={(id: Id) => onChange(id)}
    >
      <Tabs.List
        aria-label={label}
        // Several rows in a very narrow column, where the labels would overlap.
        className="flex flex-wrap border-b @xs:flex-nowrap @lg:gap-2"
      >
        {tabs.map((tab) => (
          <Tabs.Tab
            key={tab.id}
            value={tab.id}
            // Long labels take two lines when there is little room.
            className="-mb-px min-h-11 border-b-3 border-transparent px-2.5 text-center leading-tight font-medium text-muted-foreground outline-none hover:text-foreground focus-visible:bg-muted aria-selected:border-primary aria-selected:font-semibold aria-selected:text-primary"
          >
            {tab.label}
          </Tabs.Tab>
        ))}
      </Tabs.List>
    </Tabs.Root>
  );
}
