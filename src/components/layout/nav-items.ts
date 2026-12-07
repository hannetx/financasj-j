import {
  Banknote,
  CalendarDays,
  Home,
  MoreHorizontal,
  Receipt,
  TrendingUp,
  Users,
  Wallet,
} from 'lucide-react';

export const PRIMARY_NAV = [
  { to: '/', label: 'Início', icon: Home },
  { to: '/contas', label: 'Contas', icon: Wallet },
  { to: '/calendario', label: 'Calendário', icon: CalendarDays },
  { to: '/projecao', label: 'Projeção', icon: TrendingUp },
  { to: '/mais', label: 'Mais', icon: MoreHorizontal },
];

export const SECONDARY_NAV = [
  { to: '/por-pessoa', label: 'Por pessoa', icon: Users },
  { to: '/rendas', label: 'Rendas', icon: Banknote },
  { to: '/gastos', label: 'Gastos', icon: Receipt },
];

/** Todas as seções do app, usado na lista compacta do sidebar desktop. */
export const ALL_SECTIONS_NAV = [
  { to: '/', label: 'Início', icon: Home },
  { to: '/contas', label: 'Contas', icon: Wallet },
  { to: '/rendas', label: 'Rendas', icon: Banknote },
  { to: '/gastos', label: 'Gastos', icon: Receipt },
  { to: '/calendario', label: 'Calendário', icon: CalendarDays },
  { to: '/projecao', label: 'Projeção', icon: TrendingUp },
  { to: '/por-pessoa', label: 'Por pessoa', icon: Users },
  { to: '/mais', label: 'Mais', icon: MoreHorizontal },
];
