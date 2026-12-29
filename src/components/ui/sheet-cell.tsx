// Células de tabela editáveis, no estilo planilha: sem bordas pesadas, foco
// sutil, preenchem a célula inteira. Usadas nas telas de Contas, Rendas e Gastos.

import * as React from 'react';
import { cn } from '../../lib/utils';

const baseCellClass =
  'w-full min-w-0 rounded-md border border-transparent bg-transparent px-2 py-1.5 text-sm text-foreground outline-none transition-colors hover:border-border focus:border-ring focus:bg-card focus:ring-1 focus:ring-ring';

export const SheetInput = React.forwardRef<HTMLInputElement, React.InputHTMLAttributes<HTMLInputElement>>(
  ({ className, ...props }, ref) => (
    <input ref={ref} className={cn(baseCellClass, className)} {...props} />
  ),
);
SheetInput.displayName = 'SheetInput';

interface SheetSelectOption {
  value: string;
  label: string;
}

interface SheetSelectProps extends Omit<React.SelectHTMLAttributes<HTMLSelectElement>, 'children'> {
  options: SheetSelectOption[];
}

export const SheetSelect = React.forwardRef<HTMLSelectElement, SheetSelectProps>(
  ({ className, options, ...props }, ref) => (
    <select ref={ref} className={cn(baseCellClass, 'cursor-pointer', className)} {...props}>
      {options.map((opt) => (
        <option key={opt.value} value={opt.value}>
          {opt.label}
        </option>
      ))}
    </select>
  ),
);
SheetSelect.displayName = 'SheetSelect';

export function SheetCheckbox({
  className,
  ...props
}: React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input
      type="checkbox"
      className={cn(
        'h-4 w-4 cursor-pointer rounded border-border text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
        className,
      )}
      {...props}
    />
  );
}

export function SheetTable({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <div className={cn('overflow-x-auto rounded-2xl border border-border bg-card', className)}>
      <table className="w-full border-collapse text-sm">{children}</table>
    </div>
  );
}

export function SheetTh({
  children,
  className,
  title,
}: {
  children: React.ReactNode;
  className?: string;
  title?: string;
}) {
  return (
    <th
      title={title}
      className={cn(
        'whitespace-nowrap border-b border-border bg-muted/50 px-2 py-2 text-left text-xs font-semibold text-muted-foreground',
        className,
      )}
    >
      {children}
    </th>
  );
}

export function SheetTd({ children, className }: { children: React.ReactNode; className?: string }) {
  return <td className={cn('border-b border-border px-1 py-1 align-middle', className)}>{children}</td>;
}
