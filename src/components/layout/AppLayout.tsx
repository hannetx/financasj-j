import { Outlet } from 'react-router-dom';
import { Sidebar } from './Sidebar';
import { BottomNav } from './BottomNav';
import { QuickExpenseDialog } from '../quick-expense-dialog';
import { QuickExpenseProvider } from '../../context/QuickExpenseContext';

export function AppLayout() {
  return (
    <QuickExpenseProvider>
      <div className="flex min-h-screen bg-background">
        <Sidebar />
        <div className="flex min-h-screen min-w-0 flex-1 flex-col">
          <main className="min-w-0 flex-1 pb-24 md:pb-10">
            <div className="mx-auto w-full max-w-5xl px-4 py-6 md:px-8">
              <Outlet />
            </div>
          </main>
        </div>
        <BottomNav />
        <QuickExpenseDialog />
      </div>
    </QuickExpenseProvider>
  );
}
