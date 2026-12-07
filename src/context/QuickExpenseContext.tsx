import { createContext, useContext, useState, type ReactNode } from 'react';

interface QuickExpenseContextValue {
  open: boolean;
  openDialog: () => void;
  closeDialog: () => void;
}

const QuickExpenseContext = createContext<QuickExpenseContextValue | undefined>(undefined);

export function QuickExpenseProvider({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false);
  return (
    <QuickExpenseContext.Provider
      value={{ open, openDialog: () => setOpen(true), closeDialog: () => setOpen(false) }}
    >
      {children}
    </QuickExpenseContext.Provider>
  );
}

export function useQuickExpense() {
  const ctx = useContext(QuickExpenseContext);
  if (!ctx) throw new Error('useQuickExpense deve ser usado dentro de <QuickExpenseProvider>.');
  return ctx;
}
