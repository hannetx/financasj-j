import { useRef } from 'react';
import { Link } from 'react-router-dom';
import {
  Banknote,
  CalendarClock,
  ChevronRight,
  Download,
  FileSpreadsheet,
  FileText,
  Moon,
  Receipt,
  RotateCcw,
  Sun,
  Tags,
  Upload,
  Users,
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '../components/ui/card';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Switch } from '../components/ui/switch';
import { useTheme } from '../context/ThemeContext';
import { useData } from '../context/DataContext';

const QUICK_LINKS = [
  { to: '/rendas', label: 'Rendas', icon: Banknote },
  { to: '/gastos', label: 'Gastos', icon: Receipt },
  { to: '/por-pessoa', label: 'Por pessoa', icon: Users },
  { to: '/categorias', label: 'Categorias', icon: Tags },
];

export function More() {
  const { theme, toggleTheme } = useTheme();
  const { exportExcel, exportCsv, importExcel, importCsv, resetToExample, splitDay, setSplitDay } = useData();
  const excelInputRef = useRef<HTMLInputElement>(null);
  const csvInputRef = useRef<HTMLInputElement>(null);

  async function handleExcelFileSelected(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (file) await importExcel(file);
  }

  async function handleCsvFileSelected(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (file) await importCsv(file);
  }

  function handleReset() {
    if (window.confirm('Isso substitui todos os dados atuais pelos dados de exemplo. Continuar?')) {
      resetToExample();
    }
  }

  return (
    <div className="space-y-6">
      <h1 className="text-xl font-bold text-foreground">Mais</h1>

      <Card className="md:hidden">
        <CardContent className="divide-y divide-border p-0">
          {QUICK_LINKS.map(({ to, label, icon: Icon }) => (
            <Link
              key={to}
              to={to}
              className="flex items-center justify-between gap-2 px-4 py-3.5 text-sm font-medium text-foreground transition-colors hover:bg-accent/50"
            >
              <span className="flex items-center gap-2.5">
                <Icon className="h-4 w-4 text-muted-foreground" />
                {label}
              </span>
              <ChevronRight className="h-4 w-4 text-muted-foreground" />
            </Link>
          ))}
        </CardContent>
      </Card>

      <Card className="hidden md:block">
        <CardContent className="p-0">
          <Link
            to="/categorias"
            className="flex items-center justify-between gap-2 px-4 py-3.5 text-sm font-medium text-foreground transition-colors hover:bg-accent/50"
          >
            <span className="flex items-center gap-2.5">
              <Tags className="h-4 w-4 text-muted-foreground" />
              Categorias
            </span>
            <ChevronRight className="h-4 w-4 text-muted-foreground" />
          </Link>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <FileSpreadsheet className="h-4 w-4" /> Seus dados
          </CardTitle>
          <CardDescription>
            Tudo fica salvo neste navegador, neste aparelho. Para continuar em outro celular ou
            computador — ou só para ter uma cópia de segurança — exporte um arquivo e importe-o no
            outro lugar.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3 pt-0">
          <Button type="button" variant="outline" className="w-full" onClick={exportExcel}>
            <Download className="h-4 w-4" />
            Exportar para Excel (.xlsx)
          </Button>
          <Button
            type="button"
            variant="outline"
            className="w-full"
            onClick={() => excelInputRef.current?.click()}
          >
            <Upload className="h-4 w-4" />
            Importar de um Excel (.xlsx)
          </Button>
          <input
            ref={excelInputRef}
            type="file"
            accept=".xlsx,.xls"
            className="hidden"
            onChange={handleExcelFileSelected}
          />
          <p className="text-xs text-muted-foreground">
            Importar substitui todos os dados atuais pelos dados do arquivo escolhido.
          </p>

          <div className="border-t border-border pt-3">
            <p className="mb-2 flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
              <FileText className="h-3.5 w-3.5" />
              Prefere CSV? (ex.: Excel Online ou Google Sheets)
            </p>
            <div className="flex gap-2">
              <Button type="button" variant="outline" size="sm" className="flex-1" onClick={exportCsv}>
                <Download className="h-3.5 w-3.5" />
                Exportar CSV
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="flex-1"
                onClick={() => csvInputRef.current?.click()}
              >
                <Upload className="h-3.5 w-3.5" />
                Importar CSV
              </Button>
            </div>
            <input
              ref={csvInputRef}
              type="file"
              accept=".csv"
              className="hidden"
              onChange={handleCsvFileSelected}
            />
            <p className="mt-2 text-xs text-muted-foreground">
              Um único .csv com Contas, Rendas e Gastos juntos (uma coluna "tabela" diz o que é
              cada linha). Dá pra abrir e editar no Excel Online ou Google Sheets. Importar
              substitui todos os dados atuais pelos dados do arquivo.
            </p>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <CalendarClock className="h-4 w-4" />
            Divisão do salário
          </CardTitle>
        </CardHeader>
        <CardContent className="pt-0">
          <div className="flex items-center justify-between gap-3">
            <div>
              <p className="text-sm font-medium text-foreground">Dia de corte</p>
              <p className="text-xs text-muted-foreground">
                Usado no resumo "Antes e depois" do Início e do Calendário
              </p>
            </div>
            <Input
              type="number"
              min={1}
              max={28}
              value={splitDay}
              onChange={(e) => setSplitDay(Number(e.target.value))}
              className="h-10 w-20 text-center"
            />
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            {theme === 'dark' ? <Moon className="h-4 w-4" /> : <Sun className="h-4 w-4" />}
            Aparência
          </CardTitle>
        </CardHeader>
        <CardContent className="pt-0">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-foreground">Modo escuro</p>
              <p className="text-xs text-muted-foreground">Ajusta o app para ambientes com pouca luz</p>
            </div>
            <Switch checked={theme === 'dark'} onCheckedChange={toggleTheme} />
          </div>
        </CardContent>
      </Card>

      <Button type="button" variant="ghost" className="w-full text-muted-foreground" onClick={handleReset}>
        <RotateCcw className="h-4 w-4" />
        Restaurar dados de exemplo
      </Button>
    </div>
  );
}
