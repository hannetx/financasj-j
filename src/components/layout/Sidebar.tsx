import type { ComponentType } from 'react';
import { NavLink } from 'react-router-dom';
import { Plus } from 'lucide-react';
import { cn } from '../../lib/utils';
import { useQuickExpense } from '../../context/QuickExpenseContext';
import { useAuth } from '../../context/AuthContext';
import { PRIMARY_NAV, SECONDARY_NAV } from './nav-items';

export function Sidebar() {
  const { openDialog } = useQuickExpense();
  const { household } = useAuth();

  const mainItems = PRIMARY_NAV.filter((i) => i.to !== '/mais');
  const maisItem = PRIMARY_NAV.find((i) => i.to === '/mais')!;

  return (
    <aside className="hidden w-64 shrink-0 flex-col border-r border-border bg-card px-4 py-6 md:flex">
      <div className="mb-6 px-2">
        <p className="text-lg font-bold text-foreground">Finanças J&amp;J</p>
        <p className="text-sm text-muted-foreground">{household?.householdName ?? 'Nosso lar'}</p>
      </div>

      <button
        type="button"
        onClick={openDialog}
        className="mb-6 flex h-11 items-center justify-center gap-2 rounded-xl bg-primary px-4 text-sm font-semibold text-primary-foreground shadow-sm transition-opacity hover:opacity-90"
      >
        <Plus className="h-4 w-4" />
        Lançar gasto
      </button>

      <nav className="flex flex-1 flex-col gap-1">
        {mainItems.map((item) => (
          <SidebarLink key={item.to} to={item.to} label={item.label} icon={item.icon} />
        ))}

        <p className="mt-5 px-3 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
          Mais detalhes
        </p>
        {SECONDARY_NAV.map((item) => (
          <SidebarLink key={item.to} to={item.to} label={item.label} icon={item.icon} />
        ))}
      </nav>

      <SidebarLink to={maisItem.to} label={maisItem.label} icon={maisItem.icon} />
    </aside>
  );
}

function SidebarLink({
  to,
  label,
  icon: Icon,
}: {
  to: string;
  label: string;
  icon: ComponentType<{ className?: string }>;
}) {
  return (
    <NavLink
      to={to}
      className={({ isActive }) =>
        cn(
          'flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-muted-foreground transition-colors hover:bg-accent hover:text-accent-foreground',
          isActive && 'bg-secondary text-secondary-foreground',
        )
      }
    >
      <Icon className="h-5 w-5" />
      {label}
    </NavLink>
  );
}
