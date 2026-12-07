import type { ReactNode } from 'react';
import { Card, CardContent } from './ui/card';
import { formatBRL } from '../lib/finance';
import { cn } from '../lib/utils';

interface StatCardProps {
  label: string;
  value: number;
  icon?: ReactNode;
  tone?: 'default' | 'success' | 'destructive' | 'muted';
  hint?: string;
}

const TONE_CLASSES: Record<NonNullable<StatCardProps['tone']>, string> = {
  default: 'text-foreground',
  success: 'text-success',
  destructive: 'text-destructive',
  muted: 'text-muted-foreground',
};

export function StatCard({ label, value, icon, tone = 'default', hint }: StatCardProps) {
  return (
    <Card>
      <CardContent className="flex flex-col gap-1 p-4">
        <div className="flex items-center justify-between">
          <span className="text-xs font-medium text-muted-foreground">{label}</span>
          {icon && <span className="text-muted-foreground">{icon}</span>}
        </div>
        <span className={cn('tabular-nums-amount text-xl font-bold', TONE_CLASSES[tone])}>
          {formatBRL(value)}
        </span>
        {hint && <span className="text-xs text-muted-foreground">{hint}</span>}
      </CardContent>
    </Card>
  );
}
