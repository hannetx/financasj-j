import { useState, type FormEvent } from 'react';
import { LogOut, Mail, Moon, Sun, Users, X } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '../components/ui/card';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import { Switch } from '../components/ui/switch';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { useInviteMutations, usePendingInvites } from '../hooks/useFinance';

export function More() {
  const { session, household, signOut } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const { data: invites } = usePendingInvites();
  const { create, cancel } = useInviteMutations();
  const [email, setEmail] = useState('');

  function handleInvite(e: FormEvent) {
    e.preventDefault();
    if (!email.trim()) return;
    create.mutate(email.trim(), { onSuccess: () => setEmail('') });
  }

  return (
    <div className="space-y-6">
      <h1 className="text-xl font-bold text-foreground">Mais</h1>

      <Card>
        <CardHeader>
          <CardTitle>Conta</CardTitle>
          <CardDescription>{session?.user.email}</CardDescription>
        </CardHeader>
        <CardContent className="pt-0">
          <p className="text-sm text-muted-foreground">
            Casa: <span className="font-medium text-foreground">{household?.householdName ?? 'Nosso lar'}</span>
          </p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Users className="h-4 w-4" /> Convidar parceiro
          </CardTitle>
          <CardDescription>
            Envie um convite por e-mail. Quando essa pessoa criar a conta com esse e-mail, ela
            entra automaticamente na mesma casa financeira, com os mesmos dados.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4 pt-0">
          <form onSubmit={handleInvite} className="flex gap-2">
            <div className="flex-1 space-y-1.5">
              <Label htmlFor="invite-email" className="sr-only">
                E-mail do parceiro
              </Label>
              <Input
                id="invite-email"
                type="email"
                placeholder="parceiro@exemplo.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>
            <Button type="submit" disabled={create.isPending}>
              <Mail className="h-4 w-4" />
              Convidar
            </Button>
          </form>

          {invites && invites.length > 0 && (
            <ul className="space-y-2">
              {invites.map((invite) => (
                <li
                  key={invite.id}
                  className="flex items-center justify-between rounded-xl border border-border px-3.5 py-2.5 text-sm"
                >
                  <span className="text-foreground">{invite.email}</span>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    aria-label="Cancelar convite"
                    onClick={() => cancel.mutate(invite.id)}
                  >
                    <X className="h-4 w-4" />
                  </Button>
                </li>
              ))}
            </ul>
          )}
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

      <Button type="button" variant="outline" className="w-full" onClick={() => signOut()}>
        <LogOut className="h-4 w-4" />
        Sair
      </Button>
    </div>
  );
}
