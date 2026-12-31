import Link from 'next/link';
import { CheckCircle2, MessageCircle, Plus, Send, Upload, UserX } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { WhatsAppSettingsForm } from '@/components/whatsapp-settings-form';
import { requireUser } from '@/lib/auth';
import { readDb } from '@/lib/db';
import { formatDate } from '@/lib/format';
import { getWhatsAppConfig } from '@/lib/whatsapp-server';
import { isValidPhone, normalizePhone, statsOf } from '@/lib/whatsapp';
import type { BroadcastStatus } from '@/lib/types';

const STATUS_LABELS: Record<BroadcastStatus, string> = {
  draft: 'Черновик',
  sending: 'Отправляется',
  done: 'Завершена',
  cancelled: 'Отменена',
};

const STATUS_CLASS: Record<BroadcastStatus, string> = {
  draft: 'border-white/10 bg-white/5 text-muted-foreground',
  sending: 'border-violet-400/30 bg-violet-500/15 text-violet-200',
  done: 'border-emerald-400/25 bg-emerald-500/10 text-emerald-200',
  cancelled: 'border-white/10 bg-white/5 text-muted-foreground line-through',
};

export default async function BroadcastsPage() {
  await requireUser();
  const db = await readDb();
  const config = getWhatsAppConfig();

  const withPhone = db.clients.filter((client) => isValidPhone(normalizePhone(client.phone))).length;
  const optOut = db.clients.filter((client) => client.whatsappOptOut).length;
  const sentMessages = db.broadcastRecipients.filter((item) => item.status === 'sent').length;
  const broadcasts = [...db.broadcasts].sort((a, b) => b.createdAt.localeCompare(a.createdAt));

  const cards = [
    { label: 'Клиентов с номером', value: withPhone, hint: `всего карточек: ${db.clients.length}`, icon: MessageCircle },
    { label: 'Отписались', value: optOut, hint: 'в рассылки не попадают', icon: UserX },
    { label: 'Сообщений отправлено', value: sentMessages, hint: 'за всё время', icon: Send },
    { label: 'Рассылок', value: broadcasts.length, hint: 'черновики и завершённые', icon: CheckCircle2 },
  ];

  return (
    <div className="space-y-6">
      <header className="fade-up flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm text-muted-foreground">whatsapp</p>
          <h1 className="mt-1 font-headline text-3xl font-semibold tracking-tight">Рассылки</h1>
          <p className="mt-2 max-w-2xl text-sm text-muted-foreground">
            Соберите аудиторию по статусу или тегам, напишите сообщение с подстановкой имени и отправьте —
            по ссылке через WhatsApp Web или автоматически через API.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button asChild variant="outline" className="border-white/10 bg-white/5">
            <Link href="/clients/import">
              <Upload className="mr-2 h-4 w-4" /> Импорт номеров
            </Link>
          </Button>
          <Button asChild>
            <Link href="/broadcasts/new">
              <Plus className="mr-2 h-4 w-4" /> Новая рассылка
            </Link>
          </Button>
        </div>
      </header>

      <section
        className="glass fade-up flex flex-wrap items-center gap-4 rounded-2xl p-5"
        style={{ animationDelay: '60ms' }}
      >
        <span className="relative flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-500/30 to-cyan-400/20">
          <MessageCircle className="h-5 w-5 text-emerald-200" />
          <span
            className={
              config.ready
                ? 'absolute -right-0.5 -top-0.5 h-2.5 w-2.5 rounded-full bg-emerald-400 pulse-dot'
                : 'absolute -right-0.5 -top-0.5 h-2.5 w-2.5 rounded-full bg-amber-400'
            }
          />
        </span>
        <div className="min-w-[240px] flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-headline text-sm font-semibold">{config.label}</span>
            <Badge variant="outline" className="border-white/10 bg-white/5 text-[11px] uppercase tracking-wide">
              {config.automatic ? 'автоотправка' : 'ссылки'}
            </Badge>
            {config.from ? <span className="text-xs text-muted-foreground">{config.from}</span> : null}
          </div>
          <p className="mt-1 text-xs text-muted-foreground">{config.reason}</p>
        </div>
        <code className="rounded-lg bg-black/30 px-3 py-1.5 text-[11px] text-muted-foreground">
          WHATSAPP_PROVIDER={config.mode}
        </code>
      </section>

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {cards.map((card, index) => (
          <div
            key={card.label}
            className="glass fade-up rounded-2xl p-5"
            style={{ animationDelay: `${80 + index * 40}ms` }}
          >
            <div className="flex items-center justify-between">
              <span className="text-[11px] uppercase tracking-[0.14em] text-muted-foreground">{card.label}</span>
              <card.icon className="h-4 w-4 text-muted-foreground" />
            </div>
            <p className="mt-3 font-headline text-2xl font-semibold">{card.value}</p>
            <p className="mt-1 text-xs text-muted-foreground">{card.hint}</p>
          </div>
        ))}
      </section>

      <section className="glass fade-up overflow-hidden rounded-2xl" style={{ animationDelay: '220ms' }}>
        <div className="flex items-center justify-between border-b border-white/5 px-5 py-4">
          <h2 className="font-headline text-lg font-semibold">История рассылок</h2>
          <span className="text-xs text-muted-foreground">{broadcasts.length} шт.</span>
        </div>

        {broadcasts.length === 0 ? (
          <div className="px-5 py-12 text-center text-sm text-muted-foreground">
            Пока ни одной рассылки. Начните с «Новая рассылка» — например, напоминание о встречах на неделе.
          </div>
        ) : (
          <Table>
            <TableHeader>
              <TableRow className="border-white/5 hover:bg-transparent">
                <TableHead>Рассылка</TableHead>
                <TableHead>Статус</TableHead>
                <TableHead>Отправлено</TableHead>
                <TableHead>Пропущено</TableHead>
                <TableHead>Дата</TableHead>
                <TableHead />
              </TableRow>
            </TableHeader>
            <TableBody>
              {broadcasts.map((broadcast) => {
                const stats = statsOf(db.broadcastRecipients.filter((item) => item.broadcastId === broadcast.id));
                return (
                  <TableRow key={broadcast.id} className="border-white/5">
                    <TableCell>
                      <Link href={`/broadcasts/${broadcast.id}`} className="font-medium hover:text-primary">
                        {broadcast.title}
                      </Link>
                      <p className="mt-0.5 line-clamp-1 max-w-md text-xs text-muted-foreground">{broadcast.body}</p>
                    </TableCell>
                    <TableCell>
                      <Badge variant="outline" className={STATUS_CLASS[broadcast.status]}>
                        {STATUS_LABELS[broadcast.status]}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-sm">
                      {stats.sent} / {stats.total - stats.skipped}
                    </TableCell>
                    <TableCell className="text-sm text-muted-foreground">{stats.skipped}</TableCell>
                    <TableCell className="text-sm text-muted-foreground">{formatDate(broadcast.createdAt)}</TableCell>
                    <TableCell className="text-right">
                      <Button asChild size="sm" variant="ghost" className="text-muted-foreground hover:text-foreground">
                        <Link href={`/broadcasts/${broadcast.id}`}>Открыть</Link>
                      </Button>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        )}
      </section>

      <WhatsAppSettingsForm settings={db.whatsapp} config={config} />
    </div>
  );
}
