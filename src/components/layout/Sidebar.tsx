import type { ComponentType } from 'react';
import { NavLink } from 'react-router-dom';
import { Plus } from 'lucide-react';
import { cn } from '../../lib/utils';
import { useQuickExpense } from '../../context/QuickExpenseContext';
import { YearMonthNav } from '../year-month-nav';
import { ALL_SECTIONS_NAV } from './nav-items';

export function Sidebar() {
  const { openDialog } = useQuickExpense();

  return (
    <aside className="sticky top-0 hidden h-screen w-64 shrink-0 flex-col border-r border-border bg-card px-4 py-6 md:flex">
      <div className="mb-5 px-2">
        <p className="text-lg font-bold text-foreground">Finanças J&amp;J</p>
        <p className="text-sm text-muted-foreground">Jô &amp; João</p>
      </div>

      <button
        type="button"
        onClick={openDialog}
        className="mb-5 flex h-11 items-center justify-center gap-2 rounded-xl bg-primary px-4 text-sm font-semibold text-primary-foreground shadow-sm transition-opacity hover:opacity-90"
      >
        <Plus className="h-4 w-4" />
        Lançar gasto
      </button>

      <YearMonthNav variant="sidebar" />

      <div className="mt-5 flex flex-1 flex-col overflow-y-auto border-t border-border pt-4">
        <p className="mb-1 px-1 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
          Seções
        </p>
        <nav className="flex flex-col gap-0.5">
          {ALL_SECTIONS_NAV.map((item) => (
            <SidebarLink key={item.to} to={item.to} label={item.label} icon={item.icon} />
          ))}
        </nav>
      </div>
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
      end={to === '/'}
      className={({ isActive }) =>
        cn(
          'flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm font-medium text-muted-foreground transition-colors hover:bg-accent hover:text-accent-foreground',
          isActive && 'bg-secondary text-secondary-foreground',
        )
      }
    >
      <Icon className="h-4 w-4" />
      {label}
    </NavLink>
  );
}
