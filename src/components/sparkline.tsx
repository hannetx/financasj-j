interface SparklineProps {
  values: number[];
  width?: number;
  height?: number;
  className?: string;
}

/** Mini gráfico de linha, leve (SVG puro, sem Recharts) para uso em listas longas. */
export function Sparkline({ values, width = 72, height = 28, className }: SparklineProps) {
  if (values.length === 0) return null;

  const max = Math.max(...values, 0.01);
  const min = Math.min(...values, 0);
  const range = max - min || 1;
  const step = width / Math.max(values.length - 1, 1);

  const points = values
    .map((v, i) => {
      const x = i * step;
      const y = height - ((v - min) / range) * height;
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(' ');

  return (
    <svg
      width={width}
      height={height}
      viewBox={`0 0 ${width} ${height}`}
      className={className}
      aria-hidden
    >
      <polyline
        points={points}
        fill="none"
        stroke="var(--primary)"
        strokeWidth={1.75}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
