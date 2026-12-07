import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { formatBRL, splitMonthKey } from '../../lib/finance';
import type { MonthKey } from '../../types/domain';

const MONTH_ABBR = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];

interface MonthlyBarChartProps {
  data: { month: MonthKey; total: number }[];
}

export function MonthlyBarChart({ data }: MonthlyBarChartProps) {
  const chartData = data.map((d) => {
    const { month } = splitMonthKey(d.month);
    return { label: MONTH_ABBR[month - 1], total: d.total, month: d.month };
  });

  return (
    <ResponsiveContainer width="100%" height={220}>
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
          formatter={(value) => [formatBRL(Number(value) || 0), 'Total']}
        />
        <Bar dataKey="total" fill="var(--primary)" radius={[6, 6, 0, 0]} maxBarSize={28} />
      </BarChart>
    </ResponsiveContainer>
  );
}
