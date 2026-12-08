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
