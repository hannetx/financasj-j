// Dados de exemplo (dezembro/2026), usados na primeira vez que o app abre e
// disponíveis a qualquer momento em Mais → Restaurar exemplo.

import type { Bill, BillEntry, Category, Expense, Income } from '../types/domain';

export function seedCategories(): Category[] {
  const top = (id: string, name: string): Category => ({ id, name, parentId: null });
  return [
    top('moradia', 'Moradia'),
    top('cartoes', 'Cartões'),
    top('emprestimos', 'Empréstimos'),
    top('educacao', 'Educação'),
    top('telefonia_internet', 'Telefonia/Internet'),
    top('mercado', 'Mercado'),
    top('acougue', 'Açougue'),
    top('ifood', 'iFood'),
    top('lazer', 'Lazer'),
    top('transporte', 'Transporte'),
    top('saude', 'Saúde'),
    top('outros', 'Outros'),
  ];
}

export function seedBills(): Bill[] {
  const base = { active: true, endMonth: null as string | null };
  return [
    { id: 'b1', ...base, name: 'Tia Lídia (cartão)', category: 'cartoes', owner: 'casal', dueDay: 5, expectedAmount: 496.12 },
    { id: 'b2', ...base, name: 'Faculdade Jô', category: 'educacao', owner: 'jo', dueDay: 6, expectedAmount: 172.2 },
    { id: 'b3', ...base, name: 'Mercado Pago (cartão)', category: 'cartoes', owner: 'casal', dueDay: 7, expectedAmount: 496.72 },
    { id: 'b4', ...base, name: 'Energia', category: 'moradia', owner: 'casal', dueDay: 8, expectedAmount: 281.28 },
    { id: 'b5', ...base, name: 'Nubank Jô', category: 'cartoes', owner: 'jo', dueDay: 9, expectedAmount: 759.65 },
    { id: 'b6', ...base, name: 'Aluguel', category: 'moradia', owner: 'casal', dueDay: 10, expectedAmount: 1100 },
    { id: 'b7', ...base, name: 'Condomínio', category: 'moradia', owner: 'casal', dueDay: 10, expectedAmount: 335 },
    { id: 'b8', ...base, name: 'Vivo Jô', category: 'telefonia_internet', owner: 'jo', dueDay: 10, expectedAmount: 71 },
    { id: 'b9', ...base, name: 'Algar (internet casa)', category: 'telefonia_internet', owner: 'casal', dueDay: 12, expectedAmount: 152 },
    { id: 'b10', ...base, name: 'PicPay (cartão)', category: 'cartoes', owner: 'casal', dueDay: 15, expectedAmount: 300 },
    { id: 'b11', ...base, name: 'Empréstimo Mercado Pago', category: 'emprestimos', owner: 'casal', dueDay: 16, expectedAmount: 120.95 },
    { id: 'b12', ...base, name: 'C&A', category: 'outros', owner: 'jo', dueDay: 20, expectedAmount: 52.01 },
    { id: 'b13', ...base, name: 'Shopee Jô', category: 'outros', owner: 'jo', dueDay: 20, expectedAmount: 80 },
    { id: 'b14', ...base, name: 'Vivo João', category: 'telefonia_internet', owner: 'joao', dueDay: 6, expectedAmount: 83.7 },
    { id: 'b15', ...base, name: 'Faculdade João', category: 'educacao', owner: 'joao', dueDay: 8, expectedAmount: 87.71 },
    { id: 'b16', ...base, name: 'Nubank João', category: 'cartoes', owner: 'joao', dueDay: 8, expectedAmount: 400 },
    { id: 'b17', ...base, name: 'Inglês João', category: 'educacao', owner: 'joao', dueDay: 10, expectedAmount: 199 },
  ];
}

export function seedIncomes(): Income[] {
  return [
    { id: 'i1', name: 'Salário João (parte 1)', owner: 'joao', amount: 2000, day: 5, kind: 'fixa', isBenefit: false },
    { id: 'i2', name: 'Salário João (parte 2)', owner: 'joao', amount: 1600, day: 20, kind: 'fixa', isBenefit: false },
    { id: 'i3', name: 'Vértice (parte 1)', owner: 'jo', amount: 1000, day: 25, kind: 'incerta', uncertainFrom: '2027-01', isBenefit: false },
    { id: 'i4', name: 'Vértice (parte 2)', owner: 'jo', amount: 800, day: 28, kind: 'incerta', uncertainFrom: '2027-01', isBenefit: false },
    { id: 'i5', name: 'Wolaci', owner: 'jo', amount: 650, day: 10, kind: 'fixa', isBenefit: false },
    { id: 'i6', name: 'Seguro', owner: 'jo', amount: 1800, day: 15, kind: 'temporaria', endMonth: '2026-12', isBenefit: false },
    { id: 'i7', name: 'Vale', owner: 'casal', amount: 720, day: 1, kind: 'fixa', isBenefit: true },
    { id: 'i8', name: 'iFood', owner: 'casal', amount: 1890, day: 1, kind: 'fixa', isBenefit: true },
  ];
}

export function seedExpenses(): Expense[] {
  return [
    { id: 'e1', date: '2026-12-02', description: 'Mercado do mês', category: 'mercado', amount: 600, paidBy: 'casal' },
    { id: 'e2', date: '2026-12-03', description: 'Açougue do mês', category: 'acougue', amount: 320, paidBy: 'casal' },
  ];
}

export function seedBillEntries(): BillEntry[] {
  return [];
}
