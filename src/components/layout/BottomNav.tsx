import { NavLink } from 'react-router-dom';
import { Plus } from 'lucide-react';
import { cn } from '../../lib/utils';
import { useQuickExpense } from '../../context/QuickExpenseContext';
import { PRIMARY_NAV } from './nav-items';

export function BottomNav() {
  const { openDialog } = useQuickExpense();
  const [inicio, contas, calendario, projecao, mais] = PRIMARY_NAV;

  const items = [inicio, contas, null, calendario, projecao, mais];

  return (
    <nav
      aria-label="Navegação principal"
      className="safe-bottom fixed inset-x-0 bottom-0 z-40 border-t border-border bg-card/95 backdrop-blur md:hidden"
    >
      <ul className="grid grid-cols-6 items-center">
        {items.map((item) => {
          if (!item) {
            return (
              <li key="fab" className="flex items-center justify-center">
                <button
                  type="button"
                  onClick={openDialog}
                  aria-label="Lançar novo gasto"
                  className="-mt-6 flex h-14 w-14 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-lg transition-transform active:scale-95"
                >
                  <Plus className="h-6 w-6" />
                </button>
              </li>
            );
          }
          const Icon = item.icon;
          return (
            <li key={item.to}>
              <NavLink
                to={item.to}
                className={({ isActive }) =>
                  cn(
                    'flex flex-col items-center gap-0.5 py-2.5 text-[11px] font-medium text-muted-foreground transition-colors',
                    isActive && 'text-primary',
                  )
                }
              >
                <Icon className="h-5 w-5" />
                <span>{item.label}</span>
              </NavLink>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
