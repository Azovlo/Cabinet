import Link from 'next/link';
import { Plus, Upload, Users } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { ClientCard, type ClientCardStats } from '@/components/client-card';
import { ListFilters } from '@/components/list-filters';
import { requireUser } from '@/lib/auth';
import { readDb } from '@/lib/db';
import { CLIENT_STATUS_LABELS, daysSince } from '@/lib/format';
import type { ClientStatus } from '@/lib/types';

export default async function ClientsPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; status?: string; tag?: string }>;
}) {
  await requireUser();
  const { q = '', status = 'all', tag = '' } = await searchParams;
  const db = await readDb();

  const done = db.appointments.filter((item) => item.status === 'done');
  const hasUpcoming = new Set(
    db.appointments
      .filter((item) => item.status === 'planned' && new Date(item.startsAt) >= new Date())
      .map((item) => item.clientId)
  );
  const statsByClient = new Map<string, ClientCardStats>();
  db.clients.forEach((client) => {
    const visits = done.filter((item) => item.clientId === client.id);
    const upcoming = db.appointments
      .filter((item) => item.clientId === client.id && item.status === 'planned' && new Date(item.startsAt) >= new Date())
      .sort((a, b) => a.startsAt.localeCompare(b.startsAt));
    const last = visits.map((item) => item.startsAt).sort().pop() ?? null;
    const gap = last ? daysSince(last) : 999;
    statsByClient.set(client.id, {
      visits: visits.length,
      ltv: db.transactions
        .filter((txn) => txn.clientId === client.id)
        .reduce((sum, txn) => sum + txn.amount, 0),
      nextVisit: upcoming[0]?.startsAt ?? null,
      lastVisit: last,
      needsAttention: client.status === 'active' && (!hasUpcoming.has(client.id) || gap >= 45),
    });
  });

  const query = q.trim().toLowerCase();
  const allTags = Array.from(new Set(db.clients.flatMap((client) => client.tags))).sort();

  const clients = db.clients
    .filter((client) => {
      const matchesStatus = status === 'all' || client.status === status;
      const matchesTag = !tag || client.tags.includes(tag);
      const haystack = [client.name, client.phone, client.telegram, client.email, client.note, ...client.tags]
        .join(' ')
        .toLowerCase();
      return matchesStatus && matchesTag && (!query || haystack.includes(query));
    })
    .sort((a, b) => {
      const first = statsByClient.get(a.id);
      const second = statsByClient.get(b.id);
      if (Boolean(second?.needsAttention) !== Boolean(first?.needsAttention)) {
        return Number(Boolean(second?.needsAttention)) - Number(Boolean(first?.needsAttention));
      }
      return (second?.ltv ?? 0) - (first?.ltv ?? 0);
    });

  return (
    <div className="space-y-6">
      <header className="fade-up flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <p className="text-sm text-muted-foreground">картотека</p>
          <h1 className="mt-1 font-headline text-3xl font-semibold tracking-tight">Клиенты</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            {clients.length} из {db.clients.length} карточек · {allTags.length} тегов
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button asChild variant="outline" className="gap-1.5 rounded-xl border-white/10 bg-white/[0.03]">
            <Link href="/clients/import">
              <Upload className="h-4 w-4" /> Импорт номеров
            </Link>
          </Button>
          <Button asChild className="gap-1.5 rounded-xl">
            <Link href="/clients/new">
              <Plus className="h-4 w-4" /> Новый клиент
            </Link>
          </Button>
        </div>
      </header>

      <div className="glass fade-up rounded-2xl p-4" style={{ animationDelay: '80ms' }}>
        <ListFilters
          basePath="/clients"
          placeholder="Имя, телефон, telegram, тег…"
          initialQuery={q}
          initialStatus={status}
          activeTag={tag}
          allLabel="Все статусы"
          tags={allTags}
          options={(Object.keys(CLIENT_STATUS_LABELS) as ClientStatus[]).map((value) => ({
            value,
            label: CLIENT_STATUS_LABELS[value],
          }))}
        />
      </div>

      {clients.length === 0 ? (
        <div className="glass fade-up rounded-2xl py-16 text-center">
          <Users className="mx-auto h-8 w-8 text-muted-foreground" />
          <p className="mt-3 text-sm text-muted-foreground">Ничего не нашлось. Попробуйте другой запрос.</p>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {clients.map((client, index) => (
            <ClientCard
              key={client.id}
              client={client}
              stats={
                statsByClient.get(client.id) ?? {
                  visits: 0,
                  ltv: 0,
                  nextVisit: null,
                  lastVisit: null,
                  needsAttention: false,
                }
              }
              delay={index * 40}
            />
          ))}
        </div>
      )}
    </div>
  );
}
