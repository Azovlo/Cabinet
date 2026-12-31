import Link from 'next/link';
import { ArrowUpRight, CalendarCheck2, Repeat2, Timer, TrendingUp } from 'lucide-react';
import { CountUp } from '@/components/count-up';
import { RevenueChart } from '@/components/revenue-chart';
import { StatCard } from '@/components/stat-card';
import { WeekdayChart } from '@/components/weekday-chart';
import { requireUser } from '@/lib/auth';
import { readDb } from '@/lib/db';
import { CLIENT_SOURCE_LABELS, formatMoney, plural } from '@/lib/format';
import type { ClientSource } from '@/lib/types';

function weekStart(date: Date, weeksAgo: number) {
  const start = new Date(date);
  start.setHours(0, 0, 0, 0);
  const weekday = start.getDay();
  start.setDate(start.getDate() + (weekday === 0 ? -6 : 1 - weekday) - weeksAgo * 7);
  return start;
}

const WEEKDAYS = ['пн', 'вт', 'ср', 'чт', 'пт', 'сб', 'вс'];

export default async function AnalyticsPage() {
  await requireUser();
  const db = await readDb();
  const now = new Date();

  const done = db.appointments.filter((item) => item.status === 'done');
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);

  const totalRevenue = db.transactions.filter((txn) => txn.amount > 0).reduce((sum, txn) => sum + txn.amount, 0);
  const monthRevenue = db.transactions
    .filter((txn) => txn.amount > 0 && new Date(txn.date) >= monthStart)
    .reduce((sum, txn) => sum + txn.amount, 0);
  const avgCheck = done.length ? Math.round(done.reduce((sum, item) => sum + item.price, 0) / done.length) : 0;

  const visitsByClient = new Map<string, number>();
  done.forEach((item) => visitsByClient.set(item.clientId, (visitsByClient.get(item.clientId) ?? 0) + 1));
  const withVisits = visitsByClient.size;
  const returning = Array.from(visitsByClient.values()).filter((count) => count >= 2).length;
  const retention = withVisits ? Math.round((returning / withVisits) * 100) : 0;

  const intervals: number[] = [];
  db.clients.forEach((client) => {
    const dates = done
      .filter((item) => item.clientId === client.id)
      .map((item) => new Date(item.startsAt).getTime())
      .sort((a, b) => a - b);
    for (let index = 1; index < dates.length; index += 1) {
      intervals.push(Math.round((dates[index] - dates[index - 1]) / 86400000));
    }
  });
  const avgInterval = intervals.length ? Math.round(intervals.reduce((sum, value) => sum + value, 0) / intervals.length) : 0;

  const revenueByWeek = Array.from({ length: 10 }, (_, index) => {
    const start = weekStart(now, 9 - index);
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

  const weekdayLoad = WEEKDAYS.map((day, index) => ({
    day,
    visits: done.filter((item) => {
      const weekday = new Date(item.startsAt).getDay();
      const normalized = weekday === 0 ? 6 : weekday - 1;
      return normalized === index;
    }).length,
  }));

  const servicesAll = db.services
    .map((service) => {
      const items = done.filter((item) => item.serviceId === service.id);
      return {
        id: service.id,
        name: service.name,
        count: items.length,
        revenue: items.reduce((sum, item) => sum + item.price, 0),
      };
    })
    .sort((a, b) => b.revenue - a.revenue);

  const services = servicesAll.filter((service) => service.count > 0).length
    ? servicesAll.filter((service) => service.count > 0)
    : servicesAll;

  const sources = (Object.keys(CLIENT_SOURCE_LABELS) as ClientSource[])
    .map((source) => ({ source, count: db.clients.filter((client) => client.source === source).length }))
    .filter((item) => item.count > 0)
    .sort((a, b) => b.count - a.count);

  const topClients = db.clients
    .map((client) => ({
      client,
      ltv: db.transactions.filter((txn) => txn.clientId === client.id).reduce((sum, txn) => sum + txn.amount, 0),
      visits: visitsByClient.get(client.id) ?? 0,
    }))
    .sort((a, b) => b.ltv - a.ltv)
    .slice(0, 5);

  const maxServiceRevenue = Math.max(1, ...services.map((service) => service.revenue));

  return (
    <div className="space-y-6">
      <header className="fade-up">
        <p className="text-sm text-muted-foreground">цифры практики</p>
        <h1 className="mt-1 font-headline text-3xl font-semibold tracking-tight">Аналитика</h1>
        <p className="mt-2 max-w-2xl text-sm text-muted-foreground">
          Доход, возвращаемость и загрузка — по вашим встречам и оплатам, без ручных таблиц.
        </p>
      </header>

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Доход за месяц"
          value={<CountUp value={monthRevenue} format="money" />}
          hint={`Всего за всё время — ${formatMoney(totalRevenue)}`}
          icon={TrendingUp}
          tone="violet"
        />
        <StatCard
          label="Средний чек"
          value={<CountUp value={avgCheck} format="money" />}
          hint={`${done.length} ${plural(done.length, 'встреча', 'встречи', 'встреч')} проведено`}
          icon={CalendarCheck2}
          tone="cyan"
          delay={80}
        />
        <StatCard
          label="Возвращаемость"
          value={<CountUp value={retention} format="percent" />}
          hint={`${returning} из ${withVisits} клиентов пришли снова`}
          icon={Repeat2}
          tone="fuchsia"
          delay={160}
        />
        <StatCard
          label="Интервал встреч"
          value={<CountUp value={avgInterval} format="days" />}
          hint="Средний ритм по всем клиентам"
          icon={Timer}
          tone="amber"
          delay={240}
        />
      </section>

      <div className="grid gap-6 xl:grid-cols-[1.5fr_1fr]">
        <section className="glass fade-up rounded-2xl p-5" style={{ animationDelay: '120ms' }}>
          <h2 className="font-headline text-lg font-semibold">Доход по неделям</h2>
          <p className="mb-2 text-xs text-muted-foreground">10 недель, по датам оплат</p>
          <RevenueChart data={revenueByWeek} />
        </section>

        <section className="glass fade-up rounded-2xl p-5" style={{ animationDelay: '180ms' }}>
          <h2 className="font-headline text-lg font-semibold">Загрузка по дням</h2>
          <p className="mb-2 text-xs text-muted-foreground">Когда у вас больше всего встреч</p>
          <WeekdayChart data={weekdayLoad} />
        </section>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <section className="glass fade-up rounded-2xl p-5" style={{ animationDelay: '220ms' }}>
          <h2 className="mb-4 font-headline text-lg font-semibold">Услуги</h2>
          <ul className="space-y-3">
            {services.map((service) => (
              <li key={service.id}>
                <div className="mb-1 flex items-baseline justify-between gap-2 text-sm">
                  <span className="truncate">{service.name}</span>
                  <span className="shrink-0 text-muted-foreground">
                    {service.count} · {formatMoney(service.revenue)}
                  </span>
                </div>
                <div className="h-2 overflow-hidden rounded-full bg-white/[0.06]">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-violet-500 to-cyan-400 transition-all duration-700"
                    style={{ width: `${Math.max(4, (service.revenue / maxServiceRevenue) * 100)}%` }}
                  />
                </div>
              </li>
            ))}
          </ul>
        </section>

        <section className="glass fade-up rounded-2xl p-5" style={{ animationDelay: '260ms' }}>
          <h2 className="mb-4 font-headline text-lg font-semibold">Откуда приходят</h2>
          <ul className="space-y-2">
            {sources.map((item) => (
              <li key={item.source} className="flex items-center justify-between rounded-xl bg-white/[0.03] px-3 py-2 text-sm">
                <span>{CLIENT_SOURCE_LABELS[item.source]}</span>
                <span className="rounded-full bg-white/[0.06] px-2 py-0.5 text-xs text-muted-foreground">{item.count}</span>
              </li>
            ))}
          </ul>
        </section>
      </div>

      <section className="glass fade-up rounded-2xl p-5" style={{ animationDelay: '300ms' }}>
        <div className="mb-4 flex items-center justify-between">
          <h2 className="font-headline text-lg font-semibold">Кто приносит больше всего</h2>
          <Link href="/clients" className="inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-primary">
            все клиенты <ArrowUpRight className="h-3.5 w-3.5" />
          </Link>
        </div>
        <ul className="grid gap-2 md:grid-cols-2">
          {topClients.map(({ client, ltv, visits }, index) => (
            <li key={client.id} className="flex items-center gap-3 rounded-xl bg-white/[0.03] px-4 py-3">
              <span className="font-headline text-sm text-muted-foreground">{index + 1}</span>
              <div className="min-w-0 flex-1">
                <Link href={`/clients/${client.id}`} className="block truncate text-sm font-medium hover:text-primary">
                  {client.name}
                </Link>
                <p className="text-[11px] text-muted-foreground">
                  {visits} {plural(visits, 'встреча', 'встречи', 'встреч')}
                </p>
              </div>
              <span className="font-headline text-sm font-semibold">{formatMoney(ltv)}</span>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
