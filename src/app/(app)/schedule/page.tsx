import Link from 'next/link';
import { ChevronLeft, ChevronRight, Clock } from 'lucide-react';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { AppointmentActions } from '@/components/appointment-actions';
import { AppointmentForm } from '@/components/appointment-form';
import { requireUser } from '@/lib/auth';
import { readDb } from '@/lib/db';
import {
  APPOINTMENT_STATUS_LABELS,
  addDays,
  avatarGradient,
  formatMoney,
  formatTime,
  initials,
  isSameDay,
  relativeDay,
  startOfDay,
} from '@/lib/format';
import { cn } from '@/lib/utils';

function mondayOf(date: Date) {
  const value = startOfDay(date);
  const weekday = value.getDay();
  value.setDate(value.getDate() + (weekday === 0 ? -6 : 1 - weekday));
  return value;
}

function toParam(date: Date) {
  return date.toISOString().slice(0, 10);
}

const statusStyles: Record<string, string> = {
  planned: 'bg-violet-500/15 text-violet-200',
  done: 'bg-emerald-500/15 text-emerald-300',
  no_show: 'bg-amber-500/15 text-amber-300',
  cancelled: 'bg-white/5 text-muted-foreground',
};

export default async function SchedulePage({
  searchParams,
}: {
  searchParams: Promise<{ week?: string; new?: string }>;
}) {
  await requireUser();
  const params = await searchParams;
  const db = await readDb();
  const today = startOfDay();
  const base = params.week ? new Date(params.week) : today;
  const monday = mondayOf(Number.isNaN(base.getTime()) ? today : base);
  const days = Array.from({ length: 7 }, (_, index) => addDays(monday, index));

  const clientsById = new Map(db.clients.map((client) => [client.id, client]));
  const byDay = (day: Date) =>
    db.appointments
      .filter((item) => isSameDay(item.startsAt, day))
      .sort((a, b) => a.startsAt.localeCompare(b.startsAt));

  const weekAppointments = days.flatMap((day) => byDay(day));
  const plannedThisWeek = weekAppointments.filter((item) => item.status === 'planned');
  const expectedRevenue = plannedThisWeek.reduce((sum, item) => sum + item.price, 0);

  const upcoming = db.appointments
    .filter((item) => item.status === 'planned' && new Date(item.startsAt) >= new Date())
    .sort((a, b) => a.startsAt.localeCompare(b.startsAt))
    .slice(0, 6);

  const weekLabel = `${new Intl.DateTimeFormat('ru-RU', { day: 'numeric', month: 'long' }).format(monday)} — ${new Intl.DateTimeFormat('ru-RU', { day: 'numeric', month: 'long', year: 'numeric' }).format(addDays(monday, 6))}`;

  return (
    <div className="space-y-6">
      <header className="fade-up flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <p className="text-sm text-muted-foreground">расписание</p>
          <h1 className="mt-1 font-headline text-3xl font-semibold tracking-tight">Записи</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            {weekLabel} · {plannedThisWeek.length} встреч на {formatMoney(expectedRevenue)} ожидаемого дохода
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1 rounded-xl border border-white/10 bg-white/[0.03] p-1">
            <Button asChild variant="ghost" size="icon" className="h-8 w-8 rounded-lg">
              <Link href={`/schedule?week=${toParam(addDays(monday, -7))}`} aria-label="Предыдущая неделя">
                <ChevronLeft className="h-4 w-4" />
              </Link>
            </Button>
            <Button asChild variant="ghost" size="sm" className="h-8 rounded-lg text-xs">
              <Link href="/schedule">Эта неделя</Link>
            </Button>
            <Button asChild variant="ghost" size="icon" className="h-8 w-8 rounded-lg">
              <Link href={`/schedule?week=${toParam(addDays(monday, 7))}`} aria-label="Следующая неделя">
                <ChevronRight className="h-4 w-4" />
              </Link>
            </Button>
          </div>
          <AppointmentForm
            clients={db.clients.map(({ id, name }) => ({ id, name }))}
            services={db.services}
            defaultOpen={params.new === '1'}
          />
        </div>
      </header>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-7">
        {days.map((day, index) => {
          const items = byDay(day);
          const isToday = isSameDay(day, today);
          return (
            <section
              key={day.toISOString()}
              className={cn(
                'glass fade-up flex min-h-[220px] flex-col rounded-2xl p-3 transition-colors',
                isToday && 'border-primary/40 bg-primary/[0.06]'
              )}
              style={{ animationDelay: `${index * 60}ms` }}
            >
              <div className="mb-3 flex items-baseline justify-between">
                <div>
                  <p className="text-[11px] uppercase tracking-[0.16em] text-muted-foreground">
                    {new Intl.DateTimeFormat('ru-RU', { weekday: 'short' }).format(day)}
                  </p>
                  <p className={cn('font-headline text-xl font-semibold', isToday && 'text-primary')}>
                    {day.getDate()}
                  </p>
                </div>
                {isToday && <span className="pulse-dot h-2 w-2 rounded-full bg-primary" />}
              </div>

              <div className="flex-1 space-y-2">
                {items.length === 0 && <p className="pt-6 text-center text-[11px] text-muted-foreground">свободно</p>}
                {items.map((item) => {
                  const client = clientsById.get(item.clientId);
                  return (
                    <div
                      key={item.id}
                      className="rounded-xl border border-white/5 bg-white/[0.04] p-2 transition-colors hover:border-primary/30 hover:bg-white/[0.07]"
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-headline text-xs font-semibold">{formatTime(item.startsAt)}</span>
                        <span className={cn('rounded-full px-1.5 py-0.5 text-[9px]', statusStyles[item.status])}>
                          {APPOINTMENT_STATUS_LABELS[item.status]}
                        </span>
                      </div>
                      {client && (
                        <Link
                          href={`/clients/${client.id}`}
                          className="mt-1 flex items-center gap-1.5 text-[11px] font-medium hover:text-primary"
                        >
                          <Avatar className="h-4 w-4">
                            <AvatarFallback
                              className="text-[7px] font-semibold text-white"
                              style={{ backgroundImage: avatarGradient(client.id + client.name) }}
                            >
                              {initials(client.name)}
                            </AvatarFallback>
                          </Avatar>
                          <span className="truncate">{client.name}</span>
                        </Link>
                      )}
                      <p className="mt-1 truncate text-[10px] text-muted-foreground">{item.serviceName}</p>
                      {item.status === 'planned' && (
                        <div className="mt-1.5">
                          <AppointmentActions appointmentId={item.id} status={item.status} iconOnly />
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </section>
          );
        })}
      </div>

      <section className="glass rounded-2xl p-5">
        <div className="mb-4 flex items-center gap-2">
          <Clock className="h-4 w-4 text-cyan-300" />
          <h2 className="font-headline text-base font-semibold">Дальше по календарю</h2>
        </div>
        {upcoming.length === 0 ? (
          <p className="py-6 text-center text-sm text-muted-foreground">Будущих записей нет.</p>
        ) : (
          <ul className="grid gap-2 md:grid-cols-2">
            {upcoming.map((item) => {
              const client = clientsById.get(item.clientId);
              return (
                <li key={item.id} className="flex items-center gap-3 rounded-xl bg-white/[0.03] px-3 py-2.5">
                  <div className="w-14 shrink-0">
                    <p className="font-headline text-sm font-semibold">{formatTime(item.startsAt)}</p>
                    <p className="text-[10px] text-muted-foreground">{relativeDay(item.startsAt)}</p>
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium">{client?.name ?? 'Клиент'}</p>
                    <p className="truncate text-[11px] text-muted-foreground">
                      {item.serviceName} · {formatMoney(item.price)}
                    </p>
                  </div>
                  <AppointmentActions appointmentId={item.id} status={item.status} compact />
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}
