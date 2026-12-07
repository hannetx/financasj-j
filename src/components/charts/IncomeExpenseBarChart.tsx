import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { formatBRL, splitMonthKey } from '../../lib/finance';
import type { MonthlyIncomeExpense } from '../../lib/finance';

const MONTH_ABBR = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];

interface IncomeExpenseBarChartProps {
  data: MonthlyIncomeExpense[];
}

export function IncomeExpenseBarChart({ data }: IncomeExpenseBarChartProps) {
  const chartData = data.map((d) => {
    const { month } = splitMonthKey(d.month);
    return { label: MONTH_ABBR[month - 1], receita: d.income, despesa: d.expense };
  });

  return (
    <ResponsiveContainer width="100%" height={240}>
      <BarChart data={chartData} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
        <CartesianGrid vertical={false} stroke="var(--border)" />
        <XAxis
          dataKey="label"
          tickLine={false}
          axisLine={false}
          tick={{ fill: 'var(--muted-foreground)', fontSize: 12 }}
        />
        <YAxis hide />
        <Tooltip
          cursor={{ fill: 'var(--muted)' }}
          contentStyle={{
            borderRadius: 12,
            border: '1px solid var(--border)',
            background: 'var(--card)',
            color: 'var(--card-foreground)',
            fontSize: 13,
          }}
          formatter={(value, name) => [formatBRL(Number(value) || 0), name === 'receita' ? 'Receita' : 'Despesa']}
        />
        <Legend
          formatter={(value) => (value === 'receita' ? 'Receita' : 'Despesa')}
          wrapperStyle={{ fontSize: 12, color: 'var(--muted-foreground)' }}
        />
        <Bar dataKey="receita" fill="var(--success)" radius={[6, 6, 0, 0]} maxBarSize={14} />
        <Bar dataKey="despesa" fill="var(--primary)" radius={[6, 6, 0, 0]} maxBarSize={14} />
      </BarChart>
    </ResponsiveContainer>
  );
}
