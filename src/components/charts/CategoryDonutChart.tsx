import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts';
import { EXPENSE_CATEGORY_LABELS, type ExpenseCategory } from '../../types/domain';
import { formatBRL } from '../../lib/finance';

export const CATEGORY_COLORS: Record<ExpenseCategory, string> = {
  mercado: '#6366f1',
  acougue: '#ec4899',
  ifood: '#f59e0b',
  lazer: '#06b6d4',
  transporte: '#8b5cf6',
  saude: '#14b8a6',
  outros: '#94a3b8',
};

interface CategoryDonutChartProps {
  data: Record<string, number>;
}

export function CategoryDonutChart({ data }: CategoryDonutChartProps) {
  const entries = Object.entries(data).filter(([, value]) => value > 0);
  const total = entries.reduce((sum, [, v]) => sum + v, 0);

  if (entries.length === 0) {
    return (
      <div className="flex h-56 items-center justify-center text-sm text-muted-foreground">
        Nenhum gasto variável neste mês.
      </div>
    );
  }

  const chartData = entries.map(([category, value]) => ({
    name: EXPENSE_CATEGORY_LABELS[category as ExpenseCategory] ?? category,
    value,
    color: CATEGORY_COLORS[category as ExpenseCategory] ?? '#94a3b8',
  }));

  return (
    <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
      <div className="relative mx-auto h-56 w-56 shrink-0">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={chartData}
              dataKey="value"
              nameKey="name"
              innerRadius="65%"
              outerRadius="100%"
              paddingAngle={2}
              stroke="none"
            >
              {chartData.map((entry) => (
                <Cell key={entry.name} fill={entry.color} />
              ))}
            </Pie>
            <Tooltip
              contentStyle={{
                borderRadius: 12,
                border: '1px solid var(--border)',
                background: 'var(--card)',
                color: 'var(--card-foreground)',
                fontSize: 13,
              }}
              formatter={(value) => formatBRL(Number(value) || 0)}
            />
          </PieChart>
        </ResponsiveContainer>
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-xs text-muted-foreground">Total</span>
          <span className="tabular-nums-amount text-lg font-bold text-foreground">
            {formatBRL(total)}
          </span>
        </div>
      </div>

      <ul className="flex-1 space-y-2">
        {chartData
          .sort((a, b) => b.value - a.value)
          .map((entry) => (
            <li key={entry.name} className="flex items-center justify-between gap-2 text-sm">
              <span className="flex items-center gap-2 text-foreground">
                <span
                  className="h-2.5 w-2.5 rounded-full"
                  style={{ backgroundColor: entry.color }}
                  aria-hidden
                />
                {entry.name}
              </span>
              <span className="tabular-nums-amount font-medium text-muted-foreground">
                {formatBRL(entry.value)}
              </span>
            </li>
          ))}
      </ul>
    </div>
  );
}
