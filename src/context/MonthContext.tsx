import { createContext, useContext, useMemo, useState, type ReactNode } from 'react';
import { currentMonthKey } from '../lib/finance';
import type { MonthKey } from '../types/domain';

interface MonthContextValue {
  month: MonthKey;
  setMonth: (month: MonthKey) => void;
}

const MonthContext = createContext<MonthContextValue | undefined>(undefined);

export function MonthProvider({ children }: { children: ReactNode }) {
  const [month, setMonth] = useState<MonthKey>(currentMonthKey());
  const value = useMemo(() => ({ month, setMonth }), [month]);
  return <MonthContext.Provider value={value}>{children}</MonthContext.Provider>;
}

export function useMonth() {
  const ctx = useContext(MonthContext);
  if (!ctx) throw new Error('useMonth deve ser usado dentro de <MonthProvider>.');
  return ctx;
}
