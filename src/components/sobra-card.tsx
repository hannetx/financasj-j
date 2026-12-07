import { TrendingDown, TrendingUp } from 'lucide-react';
import { Card, CardContent } from './ui/card';
import { formatBRL } from '../lib/finance';
import { cn } from '../lib/utils';

interface SobraCardProps {
  sobra: number;
  incomeCash: number;
}

export function SobraCard({ sobra, incomeCash }: SobraCardProps) {
  const positive = sobra >= 0;

  return (
    <Card
      className={cn(
        'overflow-hidden border-0 text-white shadow-md',
        positive
          ? 'bg-gradient-to-br from-success to-emerald-700'
          : 'bg-gradient-to-br from-destructive to-red-800',
      )}
    >
      <CardContent className="p-6">
        <div className="flex items-center justify-between">
          <span className="text-sm font-medium text-white/80">Sobra do mês</span>
          {positive ? <TrendingUp className="h-5 w-5 text-white/80" /> : <TrendingDown className="h-5 w-5 text-white/80" />}
        </div>
        <p className="tabular-nums-amount mt-2 text-4xl font-extrabold">
          {positive ? '' : '-'}
          {formatBRL(Math.abs(sobra))}
        </p>
        <p className="mt-1 text-sm text-white/80">
          {positive
            ? 'O que sobra de verdade depois de tudo'
            : 'Faltou dinheiro este mês — ajuste onde puder'}
        </p>
        <p className="mt-3 text-xs text-white/70">
          Renda em dinheiro no mês: {formatBRL(incomeCash)}
        </p>
      </CardContent>
    </Card>
  );
}
