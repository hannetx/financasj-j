// Helpers para categorias dinâmicas (cadastradas pelo usuário), compartilhadas
// entre Contas e Gastos: busca de rótulo, agrupamento e opções de <select>.

import type { Category } from '../types/domain';

export function getCategoryById(categories: Category[], id: string): Category | undefined {
  return categories.find((c) => c.id === id);
}

/** Rótulo de exibição: "Pai / Filho" quando é subcategoria, senão só o nome. */
export function getCategoryLabel(categories: Category[], id: string): string {
  const category = getCategoryById(categories, id);
  if (!category) return id || 'Sem categoria';
  if (!category.parentId) return category.name;
  const parent = getCategoryById(categories, category.parentId);
  return parent ? `${parent.name} / ${category.name}` : category.name;
}

// Paleta fixa; a categoria pega uma cor pelo hash do próprio id, então qualquer
// categoria (incluindo as que a pessoa criar) sempre cai na mesma cor.
const CATEGORY_PALETTE = [
  { dot: 'bg-emerald-500', text: 'text-emerald-700 dark:text-emerald-400', bg: 'bg-emerald-500/10' },
  { dot: 'bg-rose-500', text: 'text-rose-700 dark:text-rose-400', bg: 'bg-rose-500/10' },
  { dot: 'bg-amber-500', text: 'text-amber-700 dark:text-amber-400', bg: 'bg-amber-500/10' },
  { dot: 'bg-blue-500', text: 'text-blue-700 dark:text-blue-400', bg: 'bg-blue-500/10' },
  { dot: 'bg-violet-500', text: 'text-violet-700 dark:text-violet-400', bg: 'bg-violet-500/10' },
  { dot: 'bg-teal-500', text: 'text-teal-700 dark:text-teal-400', bg: 'bg-teal-500/10' },
  { dot: 'bg-orange-500', text: 'text-orange-700 dark:text-orange-400', bg: 'bg-orange-500/10' },
  { dot: 'bg-sky-500', text: 'text-sky-700 dark:text-sky-400', bg: 'bg-sky-500/10' },
  { dot: 'bg-pink-500', text: 'text-pink-700 dark:text-pink-400', bg: 'bg-pink-500/10' },
  { dot: 'bg-lime-500', text: 'text-lime-700 dark:text-lime-400', bg: 'bg-lime-500/10' },
] as const;

export interface CategoryColor {
  dot: string;
  text: string;
  bg: string;
}

export function getCategoryColor(id: string): CategoryColor {
  let hash = 0;
  for (let i = 0; i < id.length; i++) hash = (hash * 31 + id.charCodeAt(i)) >>> 0;
  return CATEGORY_PALETTE[hash % CATEGORY_PALETTE.length];
}

export interface CategoryOption {
  value: string;
  label: string;
}

/** Opções para <select>: categorias de topo primeiro, com suas subcategorias logo abaixo, indentadas. */
export function getCategoryOptions(categories: Category[]): CategoryOption[] {
  const tops = categories.filter((c) => !c.parentId).sort((a, b) => a.name.localeCompare(b.name));
  const options: CategoryOption[] = [];
  for (const top of tops) {
    options.push({ value: top.id, label: top.name });
    const children = categories
      .filter((c) => c.parentId === top.id)
      .sort((a, b) => a.name.localeCompare(b.name));
    for (const child of children) {
      options.push({ value: child.id, label: `— ${child.name}` });
    }
  }
  return options;
}
