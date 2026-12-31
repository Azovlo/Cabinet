'use client';

import { useState, useTransition } from 'react';
import { ArrowRight, CalendarHeart, Lock, MessageCircleHeart, Sparkles } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Logo } from '@/components/logo';
import { loginAction } from '@/lib/actions/auth';

const DEMO_ACCOUNTS = [
  { name: 'Анна Соколова', role: 'владелец практики', email: 'anna@sokolova.help' },
  { name: 'Елена Петрова', role: 'помощник', email: 'elena.p@clientdesk.ai' },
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
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden p-4 sm:p-8">
      <div aria-hidden className="pointer-events-none absolute inset-0 -z-10 overflow-hidden">
        <div className="aurora-blob aurora-blob--violet" />
        <div className="aurora-blob aurora-blob--cyan" />
        <div className="aurora-blob aurora-blob--fuchsia" />
        <div className="absolute inset-0 dot-grid opacity-50" />
      </div>

      <div className="grid w-full max-w-5xl items-center gap-10 lg:grid-cols-[1.1fr_1fr]">
        <section className="fade-up hidden lg:block">
          <div className="flex items-center gap-3">
            <span className="grid h-11 w-11 place-items-center rounded-2xl bg-gradient-to-br from-violet-500 via-fuchsia-500 to-cyan-400 text-white shadow-lg shadow-violet-500/30">
              <Logo className="h-5 w-5" />
            </span>
            <div>
              <p className="font-headline text-lg font-semibold tracking-tight">persona</p>
              <p className="text-[11px] uppercase tracking-[0.22em] text-muted-foreground">частная практика</p>
            </div>
          </div>

          <h1 className="mt-10 font-headline text-4xl font-semibold leading-tight tracking-tight">
            Клиенты, встречи и деньги
            <br />
            <span className="gradient-text">в одном спокойном месте</span>
          </h1>
          <p className="mt-4 max-w-md text-sm leading-relaxed text-muted-foreground">
            Не про воронки продаж, а про живую практику: кто придёт завтра, кому пора написать, у кого день рождения
            и сколько вы заработали за месяц.
          </p>

          <ul className="mt-8 space-y-4">
            {[
              { icon: CalendarHeart, title: 'Расписание встреч', text: 'Отметили «проведена» — оплата и заметка уже в карточке.' },
              { icon: MessageCircleHeart, title: 'Переписка и напоминания', text: 'Чат, история визитов и «пора напомнить о себе».' },
              { icon: Sparkles, title: 'Документы за минуту', text: 'Договор, счёт, акт и согласие на обработку данных.' },
            ].map((item, index) => (
              <li
                key={item.title}
                className="fade-up flex items-start gap-3"
                style={{ animationDelay: `${120 + index * 90}ms` }}
              >
                <span className="mt-0.5 grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-white/[0.06] text-primary">
                  <item.icon className="h-4 w-4" />
                </span>
                <div>
                  <p className="text-sm font-medium">{item.title}</p>
                  <p className="text-xs text-muted-foreground">{item.text}</p>
                </div>
              </li>
            ))}
          </ul>
        </section>

        <section className="glass fade-up w-full rounded-3xl p-6 sm:p-8" style={{ animationDelay: '80ms' }}>
          <div className="mb-6 flex items-center gap-3 lg:hidden">
            <span className="grid h-10 w-10 place-items-center rounded-xl bg-gradient-to-br from-violet-500 via-fuchsia-500 to-cyan-400 text-white">
              <Logo className="h-4 w-4" />
            </span>
            <span className="font-headline text-lg font-semibold">persona</span>
          </div>

          <h2 className="font-headline text-2xl font-semibold tracking-tight">Вход в кабинет</h2>
          <p className="mt-1 text-sm text-muted-foreground">Демо-доступ уже заполнен — просто нажмите «Войти».</p>

          <form onSubmit={submit} className="mt-6 space-y-4">
            <div className="grid gap-2">
              <Label htmlFor="email">Email</Label>
              <Input
                id="email"
                type="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                autoComplete="email"
                className="h-11 rounded-xl border-white/10 bg-white/[0.04]"
                required
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="password">Пароль</Label>
              <Input
                id="password"
                type="password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                autoComplete="current-password"
                className="h-11 rounded-xl border-white/10 bg-white/[0.04]"
                required
              />
            </div>

            {error && (
              <p className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-sm text-rose-200">{error}</p>
            )}

            <Button
              type="submit"
              disabled={pending}
              className="group h-11 w-full rounded-xl bg-gradient-to-r from-violet-500 via-fuchsia-500 to-cyan-400 text-white shadow-lg shadow-violet-500/25 transition-all hover:shadow-violet-500/40"
            >
              {pending ? 'Входим…' : 'Войти'}
              <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
            </Button>
          </form>

          <div className="mt-6 border-t border-white/5 pt-4">
            <p className="text-[11px] uppercase tracking-[0.18em] text-muted-foreground">демо-доступы</p>
            <div className="mt-2 space-y-1.5">
              {DEMO_ACCOUNTS.map((account) => (
                <button
                  key={account.email}
                  type="button"
                  onClick={() => {
                    setEmail(account.email);
                    setPassword(DEMO_PASSWORD);
                  }}
                  className="flex w-full items-center justify-between gap-2 rounded-xl px-2 py-1.5 text-left text-xs transition-colors hover:bg-white/[0.05]"
                >
                  <span>
                    <span className="block font-medium">{account.name}</span>
                    <span className="block text-[11px] text-muted-foreground">{account.role}</span>
                  </span>
                  <span className="text-[11px] text-muted-foreground">{account.email}</span>
                </button>
              ))}
            </div>
            <p className="mt-3 flex items-center gap-1.5 text-[11px] text-muted-foreground">
              <Lock className="h-3 w-3" /> пароль для всех аккаунтов: {DEMO_PASSWORD}
            </p>
          </div>
        </section>
      </div>
    </div>
  );
}
