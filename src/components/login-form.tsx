'use client';

import { useState, useTransition } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Logo } from '@/components/logo';
import { loginAction } from '@/lib/actions/auth';

const DEMO_ACCOUNTS = [
  { name: 'Алексей Смирнов', role: 'Администратор', email: 'alexey.s@clientdesk.ai' },
  { name: 'Елена Петрова', role: 'Менеджер', email: 'elena.p@clientdesk.ai' },
  { name: 'Дмитрий Иванов', role: 'Менеджер', email: 'dmitry.i@clientdesk.ai' },
];

const DEMO_PASSWORD = 'demo1234';

export function LoginForm() {
  const [email, setEmail] = useState(DEMO_ACCOUNTS[0].email);
  const [password, setPassword] = useState(DEMO_PASSWORD);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    setError(null);
    startTransition(async () => {
      const result = await loginAction(email, password);
      if (result && !result.ok) setError(result.error ?? 'Не удалось войти');
    });
  };

  return (
    <div className="flex min-h-screen w-full items-center justify-center bg-background p-4">
      <div className="w-full max-w-md space-y-4">
        <Card>
          <CardHeader className="text-center">
            <div className="mb-3 flex justify-center">
              <div className="flex h-14 w-14 items-center justify-center rounded-full bg-primary">
                <Logo className="h-8 w-8 text-primary-foreground" />
              </div>
            </div>
            <CardTitle className="font-headline text-2xl">ClientDesk AI</CardTitle>
            <CardDescription>Вход для сотрудников</CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={submit} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="email">Email</Label>
                <Input
                  id="email"
                  type="email"
                  autoComplete="username"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="password">Пароль</Label>
                <Input
                  id="password"
                  type="password"
                  autoComplete="current-password"
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  required
                />
              </div>
              {error && (
                <Alert variant="destructive">
                  <AlertDescription>{error}</AlertDescription>
                </Alert>
              )}
              <Button type="submit" className="w-full" disabled={pending}>
                {pending ? 'Проверяем…' : 'Войти'}
              </Button>
            </form>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium">Демо-доступы</CardTitle>
            <CardDescription>Пароль для всех аккаунтов: {DEMO_PASSWORD}</CardDescription>
          </CardHeader>
          <CardContent className="grid gap-2">
            {DEMO_ACCOUNTS.map((account) => (
              <button
                key={account.email}
                type="button"
                onClick={() => {
                  setEmail(account.email);
                  setPassword(DEMO_PASSWORD);
                }}
                className="flex items-center justify-between rounded-md border px-3 py-2 text-left text-sm transition-colors hover:bg-accent"
              >
                <span>
                  <span className="font-medium">{account.name}</span>
                  <span className="text-muted-foreground"> · {account.role}</span>
                </span>
                <span className="font-mono text-xs text-muted-foreground">{account.email}</span>
              </button>
            ))}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
