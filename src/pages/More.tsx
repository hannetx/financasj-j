import { useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Banknote,
  ChevronRight,
  Download,
  FileSpreadsheet,
  FileText,
  Moon,
  Receipt,
  RotateCcw,
  Sun,
  Upload,
  Users,
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '../components/ui/card';
import { Button } from '../components/ui/button';
import { Switch } from '../components/ui/switch';
import { useTheme } from '../context/ThemeContext';
import { useData } from '../context/DataContext';
import type { CsvTable } from '../context/DataContext';

const QUICK_LINKS = [
  { to: '/rendas', label: 'Rendas', icon: Banknote },
  { to: '/gastos', label: 'Gastos', icon: Receipt },
  { to: '/por-pessoa', label: 'Por pessoa', icon: Users },
];

const CSV_TABLES: { value: CsvTable; label: string }[] = [
  { value: 'contas', label: 'Contas' },
  { value: 'rendas', label: 'Rendas' },
  { value: 'gastos', label: 'Gastos' },
];

export function More() {
  const { theme, toggleTheme } = useTheme();
  const { exportExcel, exportCsv, importExcel, importCsv, resetToExample } = useData();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const csvInputRef = useRef<HTMLInputElement>(null);
  const [csvImportTable, setCsvImportTable] = useState<CsvTable | null>(null);

  function handleImportClick() {
    fileInputRef.current?.click();
  }

  async function handleFileSelected(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (file) await importExcel(file);
  }

  function handleCsvImportClick(table: CsvTable) {
    setCsvImportTable(table);
    csvInputRef.current?.click();
  }

  async function handleCsvFileSelected(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (file && csvImportTable) await importCsv(csvImportTable, file);
    setCsvImportTable(null);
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

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <FileSpreadsheet className="h-4 w-4" /> Seus dados
          </CardTitle>
          <CardDescription>
            Tudo fica salvo neste navegador, neste aparelho. Para continuar em outro celular ou
            computador — ou só para ter uma cópia de segurança — exporte um arquivo Excel e
            importe-o no outro lugar.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3 pt-0">
          <Button type="button" variant="outline" className="w-full" onClick={exportExcel}>
            <Download className="h-4 w-4" />
            Exportar para Excel (.xlsx)
          </Button>
          <Button type="button" variant="outline" className="w-full" onClick={handleImportClick}>
            <Upload className="h-4 w-4" />
            Importar de um Excel (.xlsx)
          </Button>
          <input
            ref={fileInputRef}
            type="file"
            accept=".xlsx,.xls"
            className="hidden"
            onChange={handleFileSelected}
          />
          <p className="text-xs text-muted-foreground">
            Importar substitui todos os dados atuais pelos dados do arquivo escolhido.
          </p>

          <div className="border-t border-border pt-3">
            <p className="mb-2 flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
              <FileText className="h-3.5 w-3.5" />
              Prefere CSV? (ex.: Excel Online ou Google Sheets)
            </p>
            <div className="space-y-2">
              {CSV_TABLES.map(({ value, label }) => (
                <div key={value} className="flex items-center gap-2">
                  <span className="w-16 shrink-0 text-sm text-foreground">{label}</span>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="flex-1"
                    onClick={() => exportCsv(value)}
                  >
                    <Download className="h-3.5 w-3.5" />
                    Exportar
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="flex-1"
                    onClick={() => handleCsvImportClick(value)}
                  >
                    <Upload className="h-3.5 w-3.5" />
                    Importar
                  </Button>
                </div>
              ))}
            </div>
            <input
              ref={csvInputRef}
              type="file"
              accept=".csv"
              className="hidden"
              onChange={handleCsvFileSelected}
            />
            <p className="mt-2 text-xs text-muted-foreground">
              Importar um .csv substitui só os dados dessa tabela — as outras continuam como
              estavam.
            </p>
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
