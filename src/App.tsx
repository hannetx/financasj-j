import { Navigate, Route, Routes } from 'react-router-dom';
import { AppLayout } from './components/layout/AppLayout';
import { RequireAuth } from './components/require-auth';
import { Login } from './pages/Login';
import { Dashboard } from './pages/Dashboard';
import { Bills } from './pages/Bills';
import { Calendar } from './pages/Calendar';
import { Projection } from './pages/Projection';
import { ByPerson } from './pages/ByPerson';
import { Incomes } from './pages/Incomes';
import { Expenses } from './pages/Expenses';
import { More } from './pages/More';

export function App() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route
        path="/"
        element={
          <RequireAuth>
            <AppLayout />
          </RequireAuth>
        }
      >
        <Route index element={<Dashboard />} />
        <Route path="contas" element={<Bills />} />
        <Route path="calendario" element={<Calendar />} />
        <Route path="projecao" element={<Projection />} />
        <Route path="por-pessoa" element={<ByPerson />} />
        <Route path="rendas" element={<Incomes />} />
        <Route path="gastos" element={<Expenses />} />
        <Route path="mais" element={<More />} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
