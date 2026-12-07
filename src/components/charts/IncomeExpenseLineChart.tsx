import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { formatBRL, splitMonthKey } from '../../lib/finance';
import type { MonthlyIncomeExpense } from '../../lib/finance';

const MONTH_ABBR = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];

interface IncomeExpenseLineChartProps {
  data: MonthlyIncomeExpense[];
}

export function IncomeExpenseLineChart({ data }: IncomeExpenseLineChartProps) {
  const chartData = data.map((d) => {
    const { month } = splitMonthKey(d.month);
    return { label: MONTH_ABBR[month - 1], receita: d.income, despesa: d.expense };
  });

  return (
    <ResponsiveContainer width="100%" height={220}>
      <LineChart data={chartData} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
        <CartesianGrid vertical={false} stroke="var(--border)" />
        <XAxis
          dataKey="label"
          tickLine={false}
          axisLine={false}
          tick={{ fill: 'var(--muted-foreground)', fontSize: 12 }}
        />
        <YAxis hide />
        <Tooltip
          contentStyle={{
            borderRadius: 12,
            border: '1px solid var(--border)',
            background: 'var(--card)',
            color: 'var(--card-foreground)',
            fontSize: 13,
          }}
          formatter={(value, name) => [formatBRL(Number(value) || 0), name === 'receita' ? 'Receita' : 'Despesa']}
        />
        <Line type="monotone" dataKey="receita" stroke="var(--success)" strokeWidth={2.5} dot={false} />
        <Line type="monotone" dataKey="despesa" stroke="var(--destructive)" strokeWidth={2.5} dot={false} />
      </LineChart>
    </ResponsiveContainer>
  );
}
