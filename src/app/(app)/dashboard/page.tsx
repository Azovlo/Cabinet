import Link from 'next/link';
import {
  ArrowRight,
  BellRing,
  CalendarDays,
  Cake,
  Coins,
  ListTodo,
  Sparkles,
  Users,
  Wallet,
} from 'lucide-react';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { AppointmentActions } from '@/components/appointment-actions';
import { AppointmentForm } from '@/components/appointment-form';
import { CountUp } from '@/components/count-up';
import { RevenueChart } from '@/components/revenue-chart';
import { StatCard } from '@/components/stat-card';
import { TaskList } from '@/components/task-list';
import { requireUser } from '@/lib/auth';
import { readDb } from '@/lib/db';
import {
  avatarGradient,
  birthdayLabel,
  daysSince,
  daysUntilBirthday,
  formatMoney,
  formatTime,
  initials,
  isSameDay,
  relativeDay,
} from '@/lib/format';
import type { Client, Interaction } from '@/lib/types';
import { cn } from '@/lib/utils';

function greeting(date: Date) {
  const hour = date.getHours();
  if (hour < 5) return 'Доброй ночи';
  if (hour < 12) return 'Доброе утро';
  if (hour < 18) return 'Добрый день';
  return 'Добрый вечер';
}

function weekStart(date: Date, weeksAgo: number) {
  const start = new Date(date);
  start.setHours(0, 0, 0, 0);
  const weekday = start.getDay();
  start.setDate(start.getDate() + (weekday === 0 ? -6 : 1 - weekday) - weeksAgo * 7);
  return start;
}

const KIND_LABELS: Record<Interaction['kind'], string> = {
  message: 'сообщение',
  note: 'заметка',
  call: 'звонок',
  meeting: 'встреча',
  email: 'письмо',
};

export default async function DashboardPage() {
  const user = await requireUser();
  const db = await readDb();
  const now = new Date();

  const clientsById = new Map(db.clients.map((client) => [client.id, client]));
  const doneAppointments = db.appointments.filter((item) => item.status === 'done');
  const todayAppointments = db.appointments
    .filter((item) => item.status === 'planned' && isSameDay(item.startsAt, now))
    .sort((a, b) => a.startsAt.localeCompare(b.startsAt));

  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
  const monthRevenue = db.transactions
    .filter((txn) => txn.amount > 0 && new Date(txn.date) >= monthStart)
    .reduce((sum, txn) => sum + txn.amount, 0);

  const nextWeek = new Date(now.getTime() + 7 * 86400000);
  const weekAhead = db.appointments.filter(
    (item) => item.status === 'planned' && new Date(item.startsAt) >= now && new Date(item.startsAt) <= nextWeek
  ).length;

  const avgCheck = doneAppointments.length
    ? Math.round(doneAppointments.reduce((sum, item) => sum + item.price, 0) / doneAppointments.length)
    : 0;

  const lastVisitByClient = new Map<string, string>();
  doneAppointments.forEach((item) => {
    const previous = lastVisitByClient.get(item.clientId);
    if (!previous || item.startsAt > previous) lastVisitByClient.set(item.clientId, item.startsAt);
  });

  const hasUpcoming = new Set(
    db.appointments
      .filter((item) => item.status === 'planned' && new Date(item.startsAt) >= now)
      .map((item) => item.clientId)
  );

  const needsAttention = db.clients
    .filter((client) => client.status === 'active')
    .map((client) => {
      const last = lastVisitByClient.get(client.id) ?? null;
      const gap = last ? daysSince(last) : 999;
      return { client, last, gap, scheduled: hasUpcoming.has(client.id) };
    })
    .filter((item) => !item.scheduled || item.gap >= 45)
    .sort((a, b) => b.gap - a.gap)
    .slice(0, 4);

  const birthdays = db.clients
    .map((client) => ({ client, inDays: daysUntilBirthday(client.birthDate) }))
    .filter((item): item is { client: Client; inDays: number } => item.inDays !== null && item.inDays <= 45)
    .sort((a, b) => a.inDays - b.inDays)
    .slice(0, 4);

  const openTasks = db.tasks.filter((task) => !task.done);

  const revenueByWeek = Array.from({ length: 8 }, (_, index) => {
    const start = weekStart(now, 7 - index);
    const end = new Date(start.getTime() + 7 * 86400000);
    const revenue = db.transactions
      .filter((txn) => {
        const date = new Date(txn.date);
        return txn.amount > 0 && date >= start && date < end;
      })
      .reduce((sum, txn) => sum + txn.amount, 0);
    return {
      week: new Intl.DateTimeFormat('ru-RU', { day: 'numeric', month: 'short' }).format(start).replace('.', ''),
      revenue,
    };
  });

  const activity = [...db.interactions].sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 6);

  return (
    <div className="space-y-8">
      <header className="fade-up flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <p className="text-sm text-muted-foreground">
            {new Intl.DateTimeFormat('ru-RU', { weekday: 'long', day: 'numeric', month: 'long' }).format(now)}
          </p>
          <h1 className="mt-1 font-headline text-3xl font-semibold tracking-tight sm:text-4xl">
            {greeting(now)}, <span className="gradient-text">{user.name.split(' ')[0]}</span>
          </h1>
          <p className="mt-2 max-w-xl text-sm text-muted-foreground">
            {todayAppointments.length > 0
              ? `Сегодня ${todayAppointments.length} встречи, первая — в ${formatTime(todayAppointments[0].startsAt)}.`
              : 'На сегодня встреч нет — хороший момент разобрать задачи и написать тем, о ком давно не слышно.'}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <AppointmentForm clients={db.clients.map(({ id, name }) => ({ id, name }))} services={db.services} />
          <Button asChild variant="outline" className="rounded-xl border-white/10 bg-white/[0.03]">
            <Link href="/clients/new">
              <Users className="h-4 w-4" /> Новый клиент
            </Link>
          </Button>
        </div>
      </header>

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Доход в этом месяце"
          value={<CountUp value={monthRevenue} format="money" />}
          hint={`Средний чек — ${formatMoney(avgCheck)}`}
          icon={Wallet}
          tone="violet"
          delay={0}
        />
        <StatCard
          label="Записей впереди"
          value={<CountUp value={weekAhead} />}
          hint="На ближайшие 7 дней"
          icon={CalendarDays}
          tone="cyan"
          delay={80}
        />
        <StatCard
          label="Клиентов в работе"
          value={<CountUp value={db.clients.filter((client) => client.status === 'active').length} />}
          hint={`Всего карточек — ${db.clients.length}`}
          icon={Users}
          tone="fuchsia"
          delay={160}
        />
        <StatCard
          label="Встреч проведено"
          value={<CountUp value={doneAppointments.length} />}
          hint={`Всего заработано — ${formatMoney(doneAppointments.reduce((sum, item) => sum + item.price, 0))}`}
          icon={Coins}
          tone="amber"
          delay={240}
        />
      </section>

      <div className="grid gap-6 xl:grid-cols-[1.55fr_1fr]">
        <section className="space-y-6">
          <div className="glass fade-up rounded-2xl p-5" style={{ animationDelay: '120ms' }}>
            <div className="mb-4 flex items-center justify-between">
              <div>
                <h2 className="font-headline text-lg font-semibold">Сегодня</h2>
                <p className="text-xs text-muted-foreground">Встречи по времени — отмечайте результат сразу</p>
              </div>
              <Button asChild variant="ghost" size="sm" className="gap-1 text-xs">
                <Link href="/schedule">
                  Вся неделя <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </Button>
            </div>

            {todayAppointments.length === 0 ? (
              <div className="rounded-xl border border-dashed border-white/10 py-10 text-center">
                <p className="text-sm text-muted-foreground">Сегодня свободно.</p>
                <p className="mt-1 text-xs text-muted-foreground">Запишите клиента или разберите задачи справа.</p>
              </div>
            ) : (
              <ul className="space-y-2">
                {todayAppointments.map((appointment, index) => {
                  const client = clientsById.get(appointment.clientId);
                  return (
                    <li
                      key={appointment.id}
                      className="fade-up group flex flex-col gap-3 rounded-xl border border-white/5 bg-white/[0.03] p-3 transition-colors hover:border-primary/30 hover:bg-white/[0.05] sm:flex-row sm:items-center"
                      style={{ animationDelay: `${160 + index * 60}ms` }}
                    >
                      <div className="flex w-16 shrink-0 flex-col">
                        <span className="font-headline text-base font-semibold">{formatTime(appointment.startsAt)}</span>
                        <span className="text-[11px] text-muted-foreground">{appointment.durationMin} мин</span>
                      </div>
                      {client && (
                        <Link href={`/clients/${client.id}`} className="flex min-w-0 flex-1 items-center gap-3">
                          <Avatar className="h-9 w-9">
                            <AvatarFallback
                              className="text-[11px] font-semibold text-white"
                              style={{ backgroundImage: avatarGradient(client.id + client.name) }}
                            >
                              {initials(client.name)}
                            </AvatarFallback>
                          </Avatar>
                          <span className="min-w-0">
                            <span className="block truncate text-sm font-medium group-hover:text-primary">{client.name}</span>
                            <span className="block truncate text-[11px] text-muted-foreground">
                              {appointment.serviceName} · {formatMoney(appointment.price)}
                            </span>
                          </span>
                        </Link>
                      )}
                      <AppointmentActions appointmentId={appointment.id} status={appointment.status} compact />
                    </li>
                  );
                })}
              </ul>
            )}
          </div>

          <div className="glass fade-up rounded-2xl p-5" style={{ animationDelay: '200ms' }}>
            <div className="mb-2 flex items-center justify-between">
              <div>
                <h2 className="font-headline text-lg font-semibold">Доход по неделям</h2>
                <p className="text-xs text-muted-foreground">Последние 8 недель по датам оплат</p>
              </div>
              <Sparkles className="h-4 w-4 text-primary" />
            </div>
            <RevenueChart data={revenueByWeek} />
          </div>
        </section>

        <section className="space-y-6">
          <div className="glass fade-up rounded-2xl p-5" style={{ animationDelay: '160ms' }}>
            <div className="mb-3 flex items-center gap-2">
              <BellRing className="h-4 w-4 text-amber-300" />
              <h2 className="font-headline text-base font-semibold">Пора напомнить о себе</h2>
            </div>
            {needsAttention.length === 0 ? (
              <p className="py-4 text-sm text-muted-foreground">Все клиенты на связи — отличная работа.</p>
            ) : (
              <ul className="space-y-2">
                {needsAttention.map(({ client, last, gap, scheduled }) => (
                  <li key={client.id}>
                    <Link
                      href={`/clients/${client.id}`}
                      className="flex items-center gap-3 rounded-xl px-2 py-2 transition-colors hover:bg-white/[0.05]"
                    >
                      <Avatar className="h-8 w-8">
                        <AvatarFallback
                          className="text-[10px] font-semibold text-white"
                          style={{ backgroundImage: avatarGradient(client.id + client.name) }}
                        >
                          {initials(client.name)}
                        </AvatarFallback>
                      </Avatar>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm">{client.name}</span>
                        <span className="block text-[11px] text-muted-foreground">
                          {last ? `последняя встреча ${relativeDay(last)}` : 'ещё не было встреч'}
                          {!scheduled ? ' · нет записи' : ''}
                        </span>
                      </span>
                      <span
                        className={cn(
                          'rounded-full px-2 py-0.5 text-[10px]',
                          gap >= 90 ? 'bg-rose-500/15 text-rose-300' : 'bg-amber-500/15 text-amber-300'
                        )}
                      >
                        {last ? `${gap} дн` : 'новый'}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="glass fade-up rounded-2xl p-5" style={{ animationDelay: '240ms' }}>
            <div className="mb-3 flex items-center gap-2">
              <Cake className="h-4 w-4 text-fuchsia-300" />
              <h2 className="font-headline text-base font-semibold">Скоро праздник</h2>
            </div>
            {birthdays.length === 0 ? (
              <p className="py-4 text-sm text-muted-foreground">В ближайшие полтора месяца дней рождения нет.</p>
            ) : (
              <ul className="space-y-2">
                {birthdays.map(({ client, inDays }) => (
                  <li key={client.id}>
                    <Link
                      href={`/clients/${client.id}`}
                      className="flex items-center justify-between gap-3 rounded-xl px-2 py-2 transition-colors hover:bg-white/[0.05]"
                    >
                      <span className="min-w-0">
                        <span className="block truncate text-sm">{client.name}</span>
                        <span className="block text-[11px] text-muted-foreground">{birthdayLabel(client.birthDate)}</span>
                      </span>
                      <span className="rounded-full bg-fuchsia-500/15 px-2 py-0.5 text-[10px] text-fuchsia-200">
                        {inDays === 0 ? 'сегодня' : `через ${inDays} дн`}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="glass fade-up rounded-2xl p-5" style={{ animationDelay: '300ms' }}>
            <div className="mb-3 flex items-center gap-2">
              <ListTodo className="h-4 w-4 text-cyan-300" />
              <h2 className="font-headline text-base font-semibold">Задачи</h2>
              <span className="ml-auto text-[11px] text-muted-foreground">{openTasks.length} открытых</span>
            </div>
            <TaskList tasks={openTasks.slice(0, 5)} clients={db.clients.map(({ id, name }) => ({ id, name }))} />
          </div>
        </section>
      </div>

      <section className="glass fade-up rounded-2xl p-5" style={{ animationDelay: '340ms' }}>
        <div className="mb-4 flex items-center justify-between">
          <h2 className="font-headline text-lg font-semibold">Последние события</h2>
          <span className="text-xs text-muted-foreground">живая лента по всем клиентам</span>
        </div>
        <ul className="space-y-2">
          {activity.map((item) => {
            const client = clientsById.get(item.clientId);
            return (
              <li key={item.id} className="flex items-start gap-3 rounded-xl px-2 py-2 transition-colors hover:bg-white/[0.04]">
                <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-primary/70" />
                <div className="min-w-0 flex-1">
                  <p className="text-sm leading-snug">
                    {client && (
                      <Link href={`/clients/${client.id}`} className="font-medium hover:text-primary">
                        {client.name}
                      </Link>
                    )}{' '}
                    <span className="text-muted-foreground">· {KIND_LABELS[item.kind]}</span>
                  </p>
                  <p className="truncate text-xs text-muted-foreground">{item.summary}</p>
                </div>
                <span className="shrink-0 text-[11px] text-muted-foreground">
                  {new Intl.DateTimeFormat('ru-RU', { day: 'numeric', month: 'short' }).format(new Date(item.createdAt))}
                </span>
              </li>
            );
          })}
        </ul>
      </section>
    </div>
  );
}
