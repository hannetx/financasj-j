import type { Category } from '../../types/domain';
import { getCategoryLabel } from '../../lib/categories';
import { getCategoryColor } from '../../lib/categoryColor';

interface CategoryShareRingsProps {
  data: Record<string, number>;
  categories: Category[];
}

const SIZE = 64;
const STROKE = 6;
const RADIUS = (SIZE - STROKE) / 2;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

export function CategoryShareRings({ data, categories }: CategoryShareRingsProps) {
  const entries = Object.entries(data).filter(([, value]) => value > 0);
  const total = entries.reduce((sum, [, v]) => sum + v, 0);

  if (total === 0) {
    return (
      <p className="py-6 text-center text-sm text-muted-foreground">
        Sem gastos no ano para calcular participação.
      </p>
    );
  }

  return (
    <div className="grid grid-cols-3 gap-4 sm:grid-cols-7">
      {entries
        .sort((a, b) => b[1] - a[1])
        .map(([category, value]) => {
          const percent = total > 0 ? (value / total) * 100 : 0;
          const color = getCategoryColor(category);
          const offset = CIRCUMFERENCE * (1 - percent / 100);

          return (
            <div key={category} className="flex flex-col items-center gap-1.5">
              <div className="relative" style={{ width: SIZE, height: SIZE }}>
                <svg width={SIZE} height={SIZE} viewBox={`0 0 ${SIZE} ${SIZE}`} className="-rotate-90">
                  <circle
                    cx={SIZE / 2}
                    cy={SIZE / 2}
                    r={RADIUS}
                    fill="none"
                    stroke="var(--muted)"
                    strokeWidth={STROKE}
                  />
                  <circle
                    cx={SIZE / 2}
                    cy={SIZE / 2}
                    r={RADIUS}
                    fill="none"
                    stroke={color}
                    strokeWidth={STROKE}
                    strokeDasharray={CIRCUMFERENCE}
                    strokeDashoffset={offset}
                    strokeLinecap="round"
                  />
                </svg>
                <span className="absolute inset-0 flex items-center justify-center text-sm font-bold text-foreground">
                  {Math.round(percent)}%
                </span>
              </div>
              <span className="text-center text-[11px] text-muted-foreground">
                {getCategoryLabel(categories, category)}
              </span>
            </div>
          );
        })}
    </div>
  );
}
