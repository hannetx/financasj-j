import { useState } from 'react';
import { ChevronLeft, Plus, Trash2 } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Button } from '../components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '../components/ui/card';
import { SheetInput } from '../components/ui/sheet-cell';
import { useCategoryMutations, useFinanceBundle } from '../hooks/useFinance';
import type { Category } from '../types/domain';
import type { CategoryInput } from '../context/DataContext';

function categoryToInput(category: Category): CategoryInput {
  const { id: _id, ...rest } = category;
  return rest;
}

export function Categories() {
  const { categories } = useFinanceBundle();
  const { create, update, remove } = useCategoryMutations();
  const [newTopName, setNewTopName] = useState('');
  const [newChildName, setNewChildName] = useState<Record<string, string>>({});

  const tops = categories.filter((c) => !c.parentId).sort((a, b) => a.name.localeCompare(b.name));

  function patchCategory(category: Category, patch: Partial<CategoryInput>) {
    update.mutate({ id: category.id, input: { ...categoryToInput(category), ...patch } });
  }

  function handleDelete(category: Category) {
    if (window.confirm(`Excluir a categoria "${category.name}"?`)) {
      remove.mutate(category.id);
    }
  }

  function addTopCategory() {
    const name = newTopName.trim();
    if (!name) return;
    create.mutate({ name, parentId: null });
    setNewTopName('');
  }

  function addSubcategory(parentId: string) {
    const name = (newChildName[parentId] ?? '').trim();
    if (!name) return;
    create.mutate({ name, parentId });
    setNewChildName((prev) => ({ ...prev, [parentId]: '' }));
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-2">
        <Link
          to="/mais"
          className="flex h-9 w-9 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-accent/50"
          aria-label="Voltar"
        >
          <ChevronLeft className="h-5 w-5" />
        </Link>
        <h1 className="text-xl font-bold text-foreground">Categorias</h1>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Suas categorias</CardTitle>
          <CardDescription>
            Usadas em Contas e Gastos. Crie subcategorias (ex.: Lazer → Cinema) para detalhar mais.
            Uma categoria em uso (numa conta, gasto, item de fatura, ou com subcategorias) não pode
            ser excluída.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3 pt-0">
          {tops.map((top) => {
            const children = categories
              .filter((c) => c.parentId === top.id)
              .sort((a, b) => a.name.localeCompare(b.name));
            return (
              <div key={top.id} className="rounded-2xl border border-border p-3">
                <div className="flex items-center gap-2">
                  <SheetInput
                    className="flex-1 font-medium"
                    value={top.name}
                    onChange={(e) => patchCategory(top, { name: e.target.value })}
                  />
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    aria-label={`Excluir categoria ${top.name}`}
                    onClick={() => handleDelete(top)}
                  >
                    <Trash2 className="h-4 w-4 text-destructive" />
                  </Button>
                </div>

                <div className="mt-2 space-y-1.5 pl-4">
                  {children.map((child) => (
                    <div key={child.id} className="flex items-center gap-2">
                      <span className="text-muted-foreground">—</span>
                      <SheetInput
                        className="flex-1"
                        value={child.name}
                        onChange={(e) => patchCategory(child, { name: e.target.value })}
                      />
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        aria-label={`Excluir subcategoria ${child.name}`}
                        onClick={() => handleDelete(child)}
                      >
                        <Trash2 className="h-4 w-4 text-destructive" />
                      </Button>
                    </div>
                  ))}
                  <div className="flex items-center gap-2 pt-1">
                    <span className="text-muted-foreground">—</span>
                    <SheetInput
                      className="flex-1"
                      placeholder="Nova subcategoria"
                      value={newChildName[top.id] ?? ''}
                      onChange={(e) => setNewChildName((prev) => ({ ...prev, [top.id]: e.target.value }))}
                      onKeyDown={(e) => e.key === 'Enter' && addSubcategory(top.id)}
                    />
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => addSubcategory(top.id)}
                    >
                      <Plus className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                </div>
              </div>
            );
          })}

          <div className="flex items-center gap-2 border-t border-border pt-3">
            <SheetInput
              className="flex-1"
              placeholder="Nova categoria"
              value={newTopName}
              onChange={(e) => setNewTopName(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && addTopCategory()}
            />
            <Button type="button" onClick={addTopCategory}>
              <Plus className="h-4 w-4" />
              Categoria
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
