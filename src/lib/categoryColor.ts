// Cor determinística por id de categoria, já que agora as categorias são
// dinâmicas (cadastradas pelo usuário) e não um enum fixo no código.

const PALETTE = [
  '#6366f1',
  '#ec4899',
  '#f59e0b',
  '#06b6d4',
  '#8b5cf6',
  '#14b8a6',
  '#ef4444',
  '#84cc16',
  '#f97316',
  '#0ea5e9',
  '#d946ef',
  '#22c55e',
];

const FALLBACK_COLOR = '#94a3b8';

function hashString(value: string): number {
  let hash = 0;
  for (let i = 0; i < value.length; i++) {
    hash = (hash * 31 + value.charCodeAt(i)) | 0;
  }
  return Math.abs(hash);
}

export function getCategoryColor(categoryId: string | undefined | null): string {
  if (!categoryId) return FALLBACK_COLOR;
  return PALETTE[hashString(categoryId) % PALETTE.length];
}
