import { describe, expect, it } from 'vitest';
import type { Bill, BillEntry, Expense, Income, IncomeEntry } from '../types/domain';
import {
  billAmountForMonth,
  expensesByCategoryForMonth,
  expensesByCategoryForYear,
  getAvailableYears,
  getMonthSummary,
  getSplitDayCashFlow,
  getMonthBillsChecklist,
  getUpcomingBills,
  incomeAmountForMonth,
  monthlyIncomeExpenseForYear,
  parseAmount,
} from './finance';

// ---------------------------------------------------------------------------
// Dados de seed (dezembro/2026) — mesmos valores da carga inicial do app.
// ---------------------------------------------------------------------------

function seedBills(): Bill[] {
  const base = { active: true, endMonth: null as string | null };
  return [
    { id: 'b1', ...base, name: 'Tia Lídia (cartão)', category: 'cartoes', owner: 'casal', dueDay: 5, expectedAmount: 496.12 },
    { id: 'b2', ...base, name: 'Faculdade Jô', category: 'educacao', owner: 'jo', dueDay: 6, expectedAmount: 172.20 },
    { id: 'b3', ...base, name: 'Mercado Pago (cartão)', category: 'cartoes', owner: 'casal', dueDay: 7, expectedAmount: 496.72 },
    { id: 'b4', ...base, name: 'Energia', category: 'moradia', owner: 'casal', dueDay: 8, expectedAmount: 281.28 },
    { id: 'b5', ...base, name: 'Nubank Jô', category: 'cartoes', owner: 'jo', dueDay: 9, expectedAmount: 759.65 },
    { id: 'b6', ...base, name: 'Aluguel', category: 'moradia', owner: 'casal', dueDay: 10, expectedAmount: 1100.00 },
    { id: 'b7', ...base, name: 'Condomínio', category: 'moradia', owner: 'casal', dueDay: 10, expectedAmount: 335.00 },
    { id: 'b8', ...base, name: 'Vivo Jô', category: 'telefonia_internet', owner: 'jo', dueDay: 10, expectedAmount: 71.00 },
    { id: 'b9', ...base, name: 'Algar (internet casa)', category: 'telefonia_internet', owner: 'casal', dueDay: 12, expectedAmount: 152.00 },
    { id: 'b10', ...base, name: 'PicPay (cartão)', category: 'cartoes', owner: 'casal', dueDay: 15, expectedAmount: 300.00 },
    { id: 'b11', ...base, name: 'Empréstimo Mercado Pago', category: 'emprestimos', owner: 'casal', dueDay: 16, expectedAmount: 120.95 },
    { id: 'b12', ...base, name: 'C&A', category: 'outros', owner: 'jo', dueDay: 20, expectedAmount: 52.01 },
    { id: 'b13', ...base, name: 'Shopee Jô', category: 'outros', owner: 'jo', dueDay: 20, expectedAmount: 80.00 },
    { id: 'b14', ...base, name: 'Vivo João', category: 'telefonia_internet', owner: 'joao', dueDay: 6, expectedAmount: 83.70 },
    { id: 'b15', ...base, name: 'Faculdade João', category: 'educacao', owner: 'joao', dueDay: 8, expectedAmount: 87.71 },
    { id: 'b16', ...base, name: 'Nubank João', category: 'cartoes', owner: 'joao', dueDay: 8, expectedAmount: 400.00 },
    { id: 'b17', ...base, name: 'Inglês João', category: 'educacao', owner: 'joao', dueDay: 10, expectedAmount: 199.00 },
  ];
}

function seedIncomes(): Income[] {
  const base = {};
  return [
    { id: 'i1', ...base, name: 'Salário João (parte 1)', owner: 'joao', amount: 2000, day: 5, kind: 'fixa', isBenefit: false },
    { id: 'i2', ...base, name: 'Salário João (parte 2)', owner: 'joao', amount: 1600, day: 20, kind: 'fixa', isBenefit: false },
    { id: 'i3', ...base, name: 'Vértice (parte 1)', owner: 'jo', amount: 1000, day: 25, kind: 'incerta', uncertainFrom: '2027-01', isBenefit: false },
    { id: 'i4', ...base, name: 'Vértice (parte 2)', owner: 'jo', amount: 800, day: 28, kind: 'incerta', uncertainFrom: '2027-01', isBenefit: false },
    { id: 'i5', ...base, name: 'Wolaci', owner: 'jo', amount: 650, day: 10, kind: 'fixa', isBenefit: false },
    { id: 'i6', ...base, name: 'Seguro', owner: 'jo', amount: 1800, day: 15, kind: 'temporaria', endMonth: '2026-12', isBenefit: false },
    { id: 'i7', ...base, name: 'Vale', owner: 'casal', amount: 720, day: 1, kind: 'fixa', isBenefit: true },
    { id: 'i8', ...base, name: 'iFood', owner: 'casal', amount: 1890, day: 1, kind: 'fixa', isBenefit: true },
  ];
}

function seedExpenses(): Expense[] {
  return [
    { id: 'e1', date: '2026-12-02', description: 'Mercado do mês', category: 'mercado', amount: 600, paidBy: 'casal' },
    { id: 'e2', date: '2026-12-03', description: 'Açougue do mês', category: 'acougue', amount: 320, paidBy: 'casal' },
  ];
}

// ---------------------------------------------------------------------------

describe('getMonthSummary — dezembro/2026 (seed)', () => {
  const summary = getMonthSummary(seedBills(), [], seedExpenses(), seedIncomes(), [], '2026-12');

  it('renda em dinheiro é R$ 7.850,00', () => {
    expect(summary.incomeCash).toBeCloseTo(7850.0, 2);
  });

  it('fixos são R$ 5.187,34', () => {
    expect(summary.fixedTotal).toBeCloseTo(5187.34, 2);
  });

  it('variáveis são R$ 920,00', () => {
    expect(summary.variableTotal).toBeCloseTo(920.0, 2);
  });

  it('sobra é R$ 1.742,66 (positiva)', () => {
    expect(summary.sobra).toBeCloseTo(1742.66, 2);
    expect(summary.sobra).toBeGreaterThan(0);
  });

  it('benefícios são R$ 2.610,00 e não afetam a sobra', () => {
    expect(summary.benefits).toBeCloseTo(2610.0, 2);
  });
});

describe('getMonthSummary — janeiro/2027 (Seguro encerrado, Vértice ligada)', () => {
  const summary = getMonthSummary(seedBills(), [], seedExpenses(), seedIncomes(), [], '2027-01', {
    useEstimatedVariable: true,
  });

  it('renda em dinheiro é R$ 6.050,00', () => {
    expect(summary.incomeCash).toBeCloseTo(6050.0, 2);
  });

  it('gasto variável estimado é R$ 920,00 (média dos últimos 3 meses com lançamentos)', () => {
    expect(summary.variableTotal).toBeCloseTo(920.0, 2);
  });

  it('sobra é -R$ 57,34 (negativa, deve aparecer em vermelho)', () => {
    expect(summary.sobra).toBeCloseTo(-57.34, 2);
    expect(summary.sobra).toBeLessThan(0);
  });
});

describe('getMonthSummary — janeiro/2027 (Vértice desligada no simulador)', () => {
  const summary = getMonthSummary(seedBills(), [], seedExpenses(), seedIncomes(), [], '2027-01', {
    useEstimatedVariable: true,
    toggles: { i3: false, i4: false },
  });

  it('renda em dinheiro cai para R$ 4.250,00', () => {
    expect(summary.incomeCash).toBeCloseTo(4250.0, 2);
  });

  it('sobra é -R$ 1.857,34', () => {
    expect(summary.sobra).toBeCloseTo(-1857.34, 2);
  });
});

describe('getUpcomingBills', () => {
  it('conta paga não aparece em "vence nos próximos 7 dias"', () => {
    const bills: Bill[] = [
      {
        id: 'x1',
        name: 'Conta de teste',
        category: 'outros',
        owner: 'casal',
        dueDay: 10,
        expectedAmount: 100,
        active: true,
        endMonth: null,
      },
    ];
    const entries: BillEntry[] = [
      { id: 'be1', billId: 'x1', month: '2026-12', amount: 100, status: 'pago' },
    ];

    const upcoming = getUpcomingBills(bills, entries, '2026-12-05', 7);
    expect(upcoming.find((u) => u.bill.id === 'x1')).toBeUndefined();
  });

  it('conta pendente que vence em até 7 dias aparece', () => {
    const bills: Bill[] = [
      {
        id: 'x2',
        name: 'Conta de teste 2',
        category: 'outros',
        owner: 'casal',
        dueDay: 10,
        expectedAmount: 50,
        active: true,
        endMonth: null,
      },
    ];
    const upcoming = getUpcomingBills(bills, [], '2026-12-05', 7);
    expect(upcoming.find((u) => u.bill.id === 'x2')).toBeDefined();
  });
});

describe('getMonthBillsChecklist', () => {
  const bills: Bill[] = [
    { id: 'c1', name: 'Vence dia 20', category: 'outros', owner: 'casal', dueDay: 20, expectedAmount: 100, active: true, endMonth: null },
    { id: 'c2', name: 'Vence dia 5', category: 'outros', owner: 'casal', dueDay: 5, expectedAmount: 50, active: true, endMonth: null },
    { id: 'c3', name: 'Inativa', category: 'outros', owner: 'casal', dueDay: 1, expectedAmount: 10, active: false, endMonth: null },
  ];

  it('ordena por dia de vencimento, ignorando contas inativas', () => {
    const items = getMonthBillsChecklist(bills, [], '2026-12');
    expect(items.map((i) => i.bill.id)).toEqual(['c2', 'c1']);
  });

  it('inclui contas já pagas no mês (não some do checklist)', () => {
    const entries: BillEntry[] = [{ id: 'e1', billId: 'c1', month: '2026-12', amount: 100, status: 'pago' }];
    const items = getMonthBillsChecklist(bills, entries, '2026-12');
    const paid = items.find((i) => i.bill.id === 'c1');
    expect(paid?.status).toBe('pago');
  });
});

describe('parseAmount', () => {
  it('entende "1.100,50"', () => {
    expect(parseAmount('1.100,50')).toBeCloseTo(1100.5, 2);
  });

  it('entende "1100,50"', () => {
    expect(parseAmount('1100,50')).toBeCloseTo(1100.5, 2);
  });

  it('entende "80"', () => {
    expect(parseAmount('80')).toBe(80);
  });
});

describe('expensesByCategoryForYear', () => {
  it('soma contas fixas e gastos variáveis nas categorias certas, e nada em outro ano', () => {
    const byYear = expensesByCategoryForYear(seedBills(), [], seedExpenses(), 2026);
    expect(byYear.mercado).toBe(600);
    expect(byYear.acougue).toBe(320);
    expect(byYear.cartoes).toBeCloseTo(496.12 * 12 + 496.72 * 12 + 759.65 * 12 + 300 * 12 + 400 * 12, 2);

    const byOtherYear = expensesByCategoryForYear(seedBills(), [], seedExpenses(), 2027);
    expect(byOtherYear.mercado).toBeUndefined();
    expect(byOtherYear.acougue).toBeUndefined();
  });
});

describe('expensesByCategoryForMonth', () => {
  it('conta sem itens entra na categoria da própria conta', () => {
    const byMonth = expensesByCategoryForMonth(seedBills(), [], seedExpenses(), '2026-12');
    expect(byMonth.cartoes).toBeCloseTo(496.12 + 496.72 + 759.65 + 300 + 400, 2);
  });

  it('conta com itens detalhados usa a categoria de cada item, não a da conta', () => {
    const bills: Bill[] = [
      { id: 'b1', active: true, name: 'Tia Lídia (cartão)', category: 'cartoes', owner: 'casal', dueDay: 5, expectedAmount: 496.12 },
    ];
    const entries: BillEntry[] = [
      {
        id: 'bl1',
        billId: 'b1',
        month: '2026-12',
        amount: 496.12,
        status: 'pendente',
        items: [
          { id: 'it1', description: 'Material inglês', amount: 155, category: 'educacao' },
          { id: 'it2', description: 'Mercado', amount: 341.12, category: 'mercado' },
        ],
      },
    ];
    const byMonth = expensesByCategoryForMonth(bills, entries, [], '2026-12');
    expect(byMonth.educacao).toBeCloseTo(155, 2);
    expect(byMonth.mercado).toBeCloseTo(341.12, 2);
    expect(byMonth.cartoes).toBeUndefined();
  });
});

describe('billAmountForMonth', () => {
  const bill: Bill = {
    id: 'b1',
    active: true,
    endMonth: null,
    name: 'Aluguel',
    category: 'moradia',
    owner: 'casal',
    dueDay: 10,
    expectedAmount: 1000,
  };

  it('usa o valor informado na criação quando não há nenhum lançamento', () => {
    expect(billAmountForMonth(bill, '2026-12', [])).toBe(1000);
  });

  it('usa o lançamento do próprio mês quando existe', () => {
    const entries: BillEntry[] = [
      { id: 'e1', billId: 'b1', month: '2026-12', amount: 1100, status: 'pendente' },
    ];
    expect(billAmountForMonth(bill, '2026-12', entries)).toBe(1100);
  });

  it('repete o valor do lançamento anterior mais recente quando o mês não tem lançamento', () => {
    const entries: BillEntry[] = [
      { id: 'e1', billId: 'b1', month: '2026-10', amount: 1050, status: 'pago' },
      { id: 'e2', billId: 'b1', month: '2026-11', amount: 1100, status: 'pago' },
    ];
    expect(billAmountForMonth(bill, '2026-12', entries)).toBe(1100);
    expect(billAmountForMonth(bill, '2027-01', entries)).toBe(1100);
  });

  it('ignora lançamentos de meses futuros ao buscar o valor anterior', () => {
    const entries: BillEntry[] = [
      { id: 'e1', billId: 'b1', month: '2026-11', amount: 1050, status: 'pago' },
      { id: 'e2', billId: 'b1', month: '2027-02', amount: 1200, status: 'pendente' },
    ];
    expect(billAmountForMonth(bill, '2026-12', entries)).toBe(1050);
  });

  it('editar o valor de um mês futuro não muda o valor do mês atual (ex.: Nubank)', () => {
    const nubank: Bill = { ...bill, id: 'b5', name: 'Nubank Jô' };
    // Dezembro (mês atual) já tem lançamento real registrado.
    const entries: BillEntry[] = [
      { id: 'e1', billId: 'b5', month: '2026-12', amount: 759.65, status: 'pago' },
    ];
    // Usuária preenche uma estimativa pra janeiro (mês futuro) sem tocar em dezembro.
    const withJaneiro: BillEntry[] = [
      ...entries,
      { id: 'e2', billId: 'b5', month: '2027-01', amount: 900, status: 'pendente' },
    ];
    expect(billAmountForMonth(nubank, '2026-12', withJaneiro)).toBe(759.65);
    expect(billAmountForMonth(nubank, '2027-01', withJaneiro)).toBe(900);
  });

  describe('carryForward: false (conta que não se repete sozinha, ex.: compra variável no cartão)', () => {
    const shopee: Bill = { ...bill, id: 'b13', name: 'Shopee Jô', carryForward: false };

    it('usa o valor da criação quando ainda não há nenhum lançamento, mesmo com carryForward false', () => {
      expect(billAmountForMonth(shopee, '2026-12', [])).toBe(1000);
    });

    it('usa o lançamento do próprio mês normalmente', () => {
      const entries: BillEntry[] = [
        { id: 'e1', billId: 'b13', month: '2026-12', amount: 80, status: 'pago' },
      ];
      expect(billAmountForMonth(shopee, '2026-12', entries)).toBe(80);
    });

    it('NÃO repete o valor de um mês anterior num mês sem lançamento próprio', () => {
      const entries: BillEntry[] = [
        { id: 'e1', billId: 'b13', month: '2026-12', amount: 80, status: 'pago' },
      ];
      expect(billAmountForMonth(shopee, '2027-01', entries)).toBe(0);
    });
  });
});

describe('incomeAmountForMonth', () => {
  const income: Income = {
    id: 'i1',
    name: 'Cartão (cashback)',
    owner: 'casal',
    amount: 100,
    day: 10,
    kind: 'fixa',
    isBenefit: false,
  };

  it('usa o valor informado na criação quando não há nenhum lançamento', () => {
    expect(incomeAmountForMonth(income, '2026-12', [])).toBe(100);
  });

  it('usa o lançamento do próprio mês quando existe', () => {
    const entries: IncomeEntry[] = [
      { id: 'e1', incomeId: 'i1', month: '2026-12', amount: 150 },
    ];
    expect(incomeAmountForMonth(income, '2026-12', entries)).toBe(150);
  });

  it('repete o valor do lançamento anterior mais recente quando o mês não tem lançamento', () => {
    const entries: IncomeEntry[] = [
      { id: 'e1', incomeId: 'i1', month: '2026-10', amount: 120 },
      { id: 'e2', incomeId: 'i1', month: '2026-11', amount: 140 },
    ];
    expect(incomeAmountForMonth(income, '2026-12', entries)).toBe(140);
  });

  it('editar o valor de um mês futuro não muda o valor do mês atual', () => {
    const entries: IncomeEntry[] = [
      { id: 'e1', incomeId: 'i1', month: '2026-12', amount: 150 },
      { id: 'e2', incomeId: 'i1', month: '2027-01', amount: 200 },
    ];
    expect(incomeAmountForMonth(income, '2026-12', entries)).toBe(150);
    expect(incomeAmountForMonth(income, '2027-01', entries)).toBe(200);
  });
});

describe('monthlyIncomeExpenseForYear', () => {
  it('dezembro/2026 bate com a sobra calculada por getMonthSummary', () => {
    const months = monthlyIncomeExpenseForYear(seedBills(), [], seedExpenses(), seedIncomes(), [], 2026);
    const dec = months.find((m) => m.month === '2026-12')!;
    const summary = getMonthSummary(seedBills(), [], seedExpenses(), seedIncomes(), [], '2026-12');
    expect(dec.income).toBe(summary.incomeCash);
    expect(dec.expense).toBeCloseTo(summary.fixedTotal + summary.variableTotal, 2);
  });

  it('retorna os 12 meses do ano, de janeiro a dezembro', () => {
    const months = monthlyIncomeExpenseForYear(seedBills(), [], seedExpenses(), seedIncomes(), [], 2026);
    expect(months).toHaveLength(12);
    expect(months[0].month).toBe('2026-01');
    expect(months[11].month).toBe('2026-12');
  });
});

describe('getAvailableYears', () => {
  it('sempre inclui o ano âncora e um antes/depois', () => {
    const years = getAvailableYears([], [], [], [], 2026);
    expect(years).toEqual([2025, 2026, 2027]);
  });

  it('inclui anos fora da faixa quando há dado real neles (ex.: renda incerta a partir de 2027-01)', () => {
    const years = getAvailableYears(seedBills(), [], seedExpenses(), seedIncomes(), 2026);
    expect(years).toContain(2027);
  });
});

describe('getSplitDayCashFlow', () => {
  const bills: Bill[] = [
    { id: 'b1', active: true, endMonth: null, name: 'Aluguel', category: 'moradia', owner: 'casal', dueDay: 10, expectedAmount: 1000 },
    { id: 'b2', active: true, endMonth: null, name: 'Cartão', category: 'cartoes', owner: 'jo', dueDay: 20, expectedAmount: 300 },
    { id: 'b3', active: true, endMonth: null, name: 'Internet', category: 'telefonia_internet', owner: 'casal', dueDay: 25, expectedAmount: 150 },
  ];
  const incomes: Income[] = [
    { id: 'i1', name: 'Salário parte 1', owner: 'joao', amount: 2000, day: 5, kind: 'fixa', isBenefit: false },
    { id: 'i2', name: 'Salário parte 2', owner: 'joao', amount: 1600, day: 20, kind: 'fixa', isBenefit: false },
  ];

  it('separa renda e contas em até-o-dia-20 (inclusive) e depois do dia 20', () => {
    const result = getSplitDayCashFlow(bills, [], incomes, [], '2026-12');
    expect(result.splitDay).toBe(20);
    // antes do dia 20: salário parte 1 (dia 5) entra; aluguel (dia 10) vence
    expect(result.before.income).toBeCloseTo(2000, 2);
    expect(result.before.bills).toBeCloseTo(1000, 2);
    expect(result.before.balance).toBeCloseTo(1000, 2);
    // dia 20 em diante: salário parte 2 (dia 20) + cartão (dia 20) + internet (dia 25)
    expect(result.after.income).toBeCloseTo(1600, 2);
    expect(result.after.bills).toBeCloseTo(300 + 150, 2);
    expect(result.after.balance).toBeCloseTo(1600 - 450, 2);
    // depois do dia 20 já se sustenta sozinho: nada a guardar
    expect(result.reserve).toBe(0);
  });

  it('usa o valor real do lançamento do mês quando existe, não o previsto', () => {
    const entries: BillEntry[] = [
      { id: 'e1', billId: 'b1', month: '2026-12', amount: 1234.56, status: 'pago' },
    ];
    const result = getSplitDayCashFlow(bills, entries, incomes, [], '2026-12');
    expect(result.before.bills).toBeCloseTo(1234.56, 2);
  });

  it('calcula quanto guardar quando o bloco de depois do dia não se sustenta sozinho', () => {
    // Salário parte 2 bem menor que as contas que vencem dia 20 em diante.
    const incomesComDeficit: Income[] = [
      { id: 'i1', name: 'Salário parte 1', owner: 'joao', amount: 2000, day: 5, kind: 'fixa', isBenefit: false },
      { id: 'i2', name: 'Salário parte 2', owner: 'joao', amount: 100, day: 20, kind: 'fixa', isBenefit: false },
    ];
    const result = getSplitDayCashFlow(bills, [], incomesComDeficit, [], '2026-12');
    // depois do dia 20: renda 100, contas 450 -> falta 350
    expect(result.after.balance).toBeCloseTo(-350, 2);
    expect(result.reserve).toBeCloseTo(350, 2);
  });
});
