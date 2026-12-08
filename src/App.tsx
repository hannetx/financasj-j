import { Route, Routes } from 'react-router-dom';
import { AppLayout } from './components/layout/AppLayout';
import { Dashboard } from './pages/Dashboard';
import { Bills } from './pages/Bills';
import { Calendar } from './pages/Calendar';
import { Projection } from './pages/Projection';
import { ByPerson } from './pages/ByPerson';
import { Incomes } from './pages/Incomes';
import { Expenses } from './pages/Expenses';
import { Categories } from './pages/Categories';
import { More } from './pages/More';

export function App() {
  return (
    <Routes>
      <Route path="/" element={<AppLayout />}>
        <Route index element={<Dashboard />} />
        <Route path="contas" element={<Bills />} />
        <Route path="calendario" element={<Calendar />} />
        <Route path="projecao" element={<Projection />} />
        <Route path="por-pessoa" element={<ByPerson />} />
        <Route path="rendas" element={<Incomes />} />
        <Route path="gastos" element={<Expenses />} />
        <Route path="categorias" element={<Categories />} />
        <Route path="mais" element={<More />} />
      </Route>
    </Routes>
  );
}
