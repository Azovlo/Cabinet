'use client';

import { useMemo, useState, useTransition } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  ArrowLeft,
  Cake,
  Download,
  Euro,
  FileText,
  MessageSquare,
  MessageCircle,
  Pencil,
  Phone,
  Plus,
  Send,
  Sparkles,
  Users,
} from 'lucide-react';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Textarea } from '@/components/ui/textarea';
import { AppointmentActions } from '@/components/appointment-actions';
import { AppointmentForm } from '@/components/appointment-form';
import { TaskList } from '@/components/task-list';
import { useToast } from '@/hooks/use-toast';
import { addInteractionAction, addTransactionAction } from '@/lib/actions/clients';
import { setClientOptOutAction } from '@/lib/actions/broadcasts';
import { renderMessage, waLink } from '@/lib/whatsapp';
import {
  APPOINTMENT_STATUS_LABELS,
  CLIENT_SOURCE_LABELS,
  CLIENT_STATUS_LABELS,
  DOC_STATUS_LABELS,
  ageFromBirthDate,
  avatarGradient,
  birthdayLabel,
  daysUntilBirthday,
  formatDate,
  formatDateTime,
  formatDayMonth,
  formatMoney,
  formatTime,
  initials,
  plural,
  relativeDay,
} from '@/lib/format';
import type {
  Appointment,
  Client,
  DocumentRecord,
  Interaction,
  InteractionKind,
  Service,
  Task,
  Transaction,
} from '@/lib/types';
import { cn } from '@/lib/utils';

interface Props {
  client: Client;
  appointments: Appointment[];
  documents: DocumentRecord[];
  interactions: Interaction[];
  transactions: Transaction[];
  tasks: Task[];
  services: Service[];
  visits: number;
  ltv: number;
  avgIntervalDays: number | null;
}

const KIND_LABELS: Record<InteractionKind, string> = {
  message: 'Сообщение',
  note: 'Заметка',
  call: 'Звонок',
  meeting: 'Встреча',
  email: 'Письмо',
};

const statusStyles: Record<string, string> = {
  planned: 'bg-violet-500/15 text-violet-200',
  done: 'bg-emerald-500/15 text-emerald-300',
  no_show: 'bg-amber-500/15 text-amber-300',
  cancelled: 'bg-white/5 text-muted-foreground',
};

export function ClientDetail({
  client,
  appointments,
  documents,
  interactions,
  transactions,
  tasks,
  services,
  visits,
  ltv,
  avgIntervalDays,
}: Props) {
  const router = useRouter();
  const { toast } = useToast();
  const [pending, startTransition] = useTransition();
  const [message, setMessage] = useState('');
  const [txnDescription, setTxnDescription] = useState('');
  const [txnAmount, setTxnAmount] = useState('');
  const [note, setNote] = useState('');
  const [noteKind, setNoteKind] = useState<InteractionKind>('note');

  const balance = transactions.reduce((sum, txn) => sum + txn.amount, 0);
  const messages = interactions.filter((item) => item.kind === 'message');
  const now = Date.now();

  const { upcoming, past } = useMemo(() => {
    const sorted = [...appointments].sort((a, b) => b.startsAt.localeCompare(a.startsAt));
    return {
      upcoming: sorted.filter((item) => item.status === 'planned' && new Date(item.startsAt).getTime() >= now),
      past: sorted.filter((item) => item.status !== 'planned' || new Date(item.startsAt).getTime() < now),
    };
  }, [appointments, now]);

  const daysWithUs = Math.max(1, Math.floor((now - new Date(client.createdAt).getTime()) / 86400000));
  const birthdayIn = daysUntilBirthday(client.birthDate);
  const age = ageFromBirthDate(client.birthDate);
  const ringCircumference = 2 * Math.PI * 52;
  const ringProgress = Math.min(1, visits / 10);

  const send = (event: React.FormEvent) => {
    event.preventDefault();
    const text = message.trim();
    if (!text) return;
    setMessage('');
    startTransition(async () => {
      const result = await addInteractionAction(client.id, text, 'message', 'employee');
      if (!result.ok) toast({ title: 'Не отправилось', description: result.error, variant: 'destructive' });
      else router.refresh();
    });
  };

  const addNote = (event: React.FormEvent) => {
    event.preventDefault();
    const text = note.trim();
    if (!text) return;
    setNote('');
    startTransition(async () => {
      const result = await addInteractionAction(client.id, text, noteKind, 'employee');
      if (!result.ok) toast({ title: 'Не сохранилось', description: result.error, variant: 'destructive' });
      else router.refresh();
    });
  };

  const addPayment = (event: React.FormEvent) => {
    event.preventDefault();
    startTransition(async () => {
      const result = await addTransactionAction(client.id, txnDescription, Number(txnAmount));
      if (!result.ok) {
        toast({ title: 'Не получилось', description: result.error, variant: 'destructive' });
        return;
      }
      setTxnDescription('');
      setTxnAmount('');
      router.refresh();
    });
  };

  const whatsappLink = waLink(
    client.phone,
    renderMessage('Здравствуйте, {{имя}}! ', client, {})
  );

  const toggleOptOut = () =>
    startTransition(async () => {
      const result = await setClientOptOutAction(client.id, !client.whatsappOptOut);
      if (!result.ok) {
        toast({ title: 'Не получилось', description: result.error, variant: 'destructive' });
        return;
      }
      toast({
        title: client.whatsappOptOut ? 'Клиент вернулся в рассылки' : 'Клиент исключён из рассылок',
      });
      router.refresh();
    });

  const congratulate = () =>
    startTransition(async () => {
      const result = await addInteractionAction(
        client.id,
        `Поздравление с днём рождения (${birthdayLabel(client.birthDate)}).`,
        'message',
        'employee'
      );
      if (result.ok) toast({ title: 'Поздравление добавлено в переписку' });
      else toast({ title: 'Ошибка', description: result.error, variant: 'destructive' });
    });

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <Button variant="ghost" size="icon" asChild className="rounded-xl">
          <Link href="/clients">
            <ArrowLeft className="h-4 w-4" />
          </Link>
        </Button>
        <div className="min-w-0 flex-1">
          <h1 className="truncate font-headline text-2xl font-semibold tracking-tight">{client.name}</h1>
          <p className="text-sm text-muted-foreground">
            {CLIENT_SOURCE_LABELS[client.source]} · с нами {daysWithUs} {plural(daysWithUs, 'день', 'дня', 'дней')}
          </p>
        </div>
        <Button variant="outline" asChild className="rounded-xl border-white/10 bg-white/[0.03]">
          <Link href={`/clients/${client.id}/edit`}>
            <Pencil className="h-4 w-4" /> Редактировать
          </Link>
        </Button>
      </div>

      <section className="glass fade-up relative overflow-hidden rounded-3xl p-6 md:p-8">
        <div className="grid gap-8 md:grid-cols-[1fr_auto]">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-3">
              <Avatar className="h-16 w-16 ring-2 ring-white/10">
                <AvatarFallback
                  className="text-lg font-semibold text-white"
                  style={{ backgroundImage: avatarGradient(client.id + client.name) }}
                >
                  {initials(client.name)}
                </AvatarFallback>
              </Avatar>
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="font-headline text-xl font-semibold">{client.name}</h2>
                  <span className="rounded-full bg-white/[0.06] px-2.5 py-0.5 text-xs text-muted-foreground">
                    {CLIENT_STATUS_LABELS[client.status]}
                  </span>
                </div>
                <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted-foreground">
                  <a href={`tel:${client.phone}`} className="inline-flex items-center gap-1.5 hover:text-primary">
                    <Phone className="h-3.5 w-3.5" /> {client.phone}
                  </a>
                  {client.telegram && <span className="text-primary/80">{client.telegram}</span>}
                  {client.email && <span className="truncate">{client.email}</span>}
                </div>
              </div>
            </div>

            {client.tags.length > 0 && (
              <div className="mt-4 flex flex-wrap gap-1.5">
                {client.tags.map((tag) => (
                  <Badge key={tag} variant="outline" className="rounded-md border-white/10 bg-white/[0.04] text-[11px] font-normal">
                    {tag}
                  </Badge>
                ))}
              </div>
            )}

            <p className="mt-4 max-w-2xl text-sm leading-relaxed text-muted-foreground">
              {client.note || 'Запрос пока не описан — добавьте пару строк в карточку.'}
            </p>

            <div className="mt-5 flex flex-wrap items-center gap-2">
              <AppointmentForm
                clients={[{ id: client.id, name: client.name }]}
                services={services}
                defaultClientId={client.id}
                triggerLabel="Записать"
              />
              <Button asChild variant="outline" className="rounded-xl border-emerald-400/30 bg-emerald-500/10 text-emerald-200">
                <a href={whatsappLink} target="_blank" rel="noreferrer">
                  <MessageCircle className="h-4 w-4" /> WhatsApp
                </a>
              </Button>
              <Button asChild variant="outline" className="rounded-xl border-white/10 bg-white/[0.03]">
                <Link href={`/documents/generate?clientId=${client.id}`}>
                  <FileText className="h-4 w-4" /> Документ
                </Link>
              </Button>
              {birthdayIn !== null && birthdayIn <= 30 && (
                <Button
                  variant="outline"
                  onClick={congratulate}
                  disabled={pending}
                  className="rounded-xl border-amber-400/30 bg-amber-400/10 text-amber-200"
                >
                  <Cake className="h-4 w-4" /> Поздравить
                </Button>
              )}
            </div>

            <div className="mt-3 flex flex-wrap items-center gap-2 text-xs">
              {client.whatsappOptOut ? (
                <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-400/30 bg-amber-500/10 px-2.5 py-1 text-amber-200">
                  отписался от рассылок
                  <button type="button" onClick={toggleOptOut} disabled={pending} className="underline hover:text-amber-100">
                    вернуть
                  </button>
                </span>
              ) : (
                <button
                  type="button"
                  onClick={toggleOptOut}
                  disabled={pending}
                  className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.03] px-2.5 py-1 text-muted-foreground transition hover:text-foreground"
                >
                  <MessageCircle className="h-3 w-3" /> исключить из рассылок
                </button>
              )}
            </div>

            <div className="mt-4 flex flex-wrap gap-x-6 gap-y-2 text-xs text-muted-foreground">
              <span className="inline-flex items-center gap-1.5">
                <Cake className="h-3.5 w-3.5" />
                {client.birthDate ? `${birthdayLabel(client.birthDate)}${age ? ` · ${age} ${plural(age, 'год', 'года', 'лет')}` : ''}` : 'дата рождения не указана'}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Users className="h-3.5 w-3.5" /> добавлен {formatDate(client.createdAt)}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-6 md:flex-col md:items-end md:gap-4">
            <div className="relative grid place-items-center">
              <svg viewBox="0 0 120 120" className="h-28 w-28 -rotate-90">
                <circle cx="60" cy="60" r="52" fill="none" stroke="currentColor" strokeWidth="8" className="text-white/[0.07]" />
                <circle
                  cx="60"
                  cy="60"
                  r="52"
                  fill="none"
                  stroke="url(#ring-gradient)"
                  strokeWidth="8"
                  strokeLinecap="round"
                  strokeDasharray={ringCircumference}
                  strokeDashoffset={ringCircumference * (1 - ringProgress)}
                  style={{ transition: 'stroke-dashoffset 1.2s cubic-bezier(0.22,1,0.36,1)' }}
                />
                <defs>
                  <linearGradient id="ring-gradient" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stopColor="#a78bfa" />
                    <stop offset="50%" stopColor="#e879f9" />
                    <stop offset="100%" stopColor="#22d3ee" />
                  </linearGradient>
                </defs>
              </svg>
              <div className="absolute text-center">
                <p className="font-headline text-2xl font-semibold">{visits}</p>
                <p className="text-[10px] uppercase tracking-wider text-muted-foreground">встреч</p>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 text-right">
              <div className="rounded-xl bg-white/[0.04] px-3 py-2">
                <p className="text-[10px] uppercase tracking-wider text-muted-foreground">вклад</p>
                <p className="font-headline text-sm font-semibold">{formatMoney(ltv)}</p>
              </div>
              <div className="rounded-xl bg-white/[0.04] px-3 py-2">
                <p className="text-[10px] uppercase tracking-wider text-muted-foreground">интервал</p>
                <p className="font-headline text-sm font-semibold">
                  {avgIntervalDays ? `${avgIntervalDays} дн` : '—'}
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      <Tabs defaultValue="visits">
        <TabsList className="glass grid h-auto w-full grid-cols-2 gap-1 rounded-2xl p-1 sm:grid-cols-5">
          {[
            ['visits', 'Записи'],
            ['chat', 'Чат'],
            ['payments', 'Оплаты'],
            ['documents', 'Документы'],
            ['history', 'История'],
          ].map(([value, label]) => (
            <TabsTrigger
              key={value}
              value={value}
              className="rounded-xl py-2 text-sm data-[state=active]:bg-gradient-to-r data-[state=active]:from-violet-500/25 data-[state=active]:to-cyan-400/15 data-[state=active]:text-foreground data-[state=active]:shadow-none"
            >
              {label}
            </TabsTrigger>
          ))}
        </TabsList>

        <TabsContent value="visits" className="mt-4 space-y-4">
          <div className="glass rounded-2xl p-5">
            <div className="mb-4 flex items-center justify-between">
              <h3 className="font-headline text-base font-semibold">Ближайшие встречи</h3>
              <span className="text-xs text-muted-foreground">{upcoming.length || 'нет'}</span>
            </div>
            {upcoming.length === 0 ? (
              <p className="py-6 text-center text-sm text-muted-foreground">Пока ничего не запланировано.</p>
            ) : (
              <ul className="space-y-2">
                {upcoming.map((item) => (
                  <AppointmentRow key={item.id} appointment={item} highlight />
                ))}
              </ul>
            )}
          </div>

          <div className="glass rounded-2xl p-5">
            <h3 className="mb-4 font-headline text-base font-semibold">История встреч</h3>
            {past.length === 0 ? (
              <p className="py-6 text-center text-sm text-muted-foreground">Встреч ещё не было.</p>
            ) : (
              <ul className="space-y-2">
                {past.map((item) => (
                  <AppointmentRow key={item.id} appointment={item} />
                ))}
              </ul>
            )}
          </div>

          <div className="glass rounded-2xl p-5">
            <h3 className="mb-4 font-headline text-base font-semibold">Задачи по клиенту</h3>
            <TaskList tasks={tasks} clients={[{ id: client.id, name: client.name }]} fixedClientId={client.id} />
          </div>
        </TabsContent>

        <TabsContent value="chat" className="mt-4">
          <div className="glass flex h-[520px] flex-col rounded-2xl p-5">
            <div className="mb-4 flex items-center gap-2 text-sm text-muted-foreground">
              <MessageSquare className="h-4 w-4" /> переписка с {client.name.split(' ')[0]}
            </div>
            <div className="flex-1 space-y-3 overflow-y-auto pr-1">
              {messages.length === 0 && (
                <p className="py-10 text-center text-sm text-muted-foreground">Сообщений пока нет — напишите первым.</p>
              )}
              {messages.map((item) => (
                <div key={item.id} className={cn('flex', item.author === 'employee' ? 'justify-end' : 'justify-start')}>
                  <div
                    className={cn(
                      'pop-in max-w-[78%] rounded-2xl px-4 py-2.5 text-sm leading-relaxed',
                      item.author === 'employee'
                        ? 'bg-gradient-to-br from-violet-500/90 to-fuchsia-500/80 text-white'
                        : 'bg-white/[0.06] text-foreground'
                    )}
                  >
                    <p>{item.summary}</p>
                    <p className={cn('mt-1 text-[10px]', item.author === 'employee' ? 'text-white/70' : 'text-muted-foreground')}>
                      {formatDateTime(item.createdAt)}
                    </p>
                  </div>
                </div>
              ))}
            </div>
            <form onSubmit={send} className="mt-4 flex gap-2">
              <Input
                value={message}
                onChange={(event) => setMessage(event.target.value)}
                placeholder="Написать сообщение…"
                className="bg-background/40"
              />
              <Button type="submit" disabled={pending} className="gap-1.5">
                <Send className="h-4 w-4" />
                <span className="hidden sm:inline">Отправить</span>
              </Button>
            </form>
          </div>
        </TabsContent>

        <TabsContent value="payments" className="mt-4 space-y-4">
          <div className="glass rounded-2xl p-5">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <p className="text-xs uppercase tracking-[0.18em] text-muted-foreground">всего оплачено</p>
                <p className="mt-1 flex items-center gap-2 font-headline text-3xl font-semibold">
                  <Euro className="h-6 w-6 text-emerald-300" />
                  {formatMoney(balance)}
                </p>
              </div>
              <form onSubmit={addPayment} className="flex flex-col gap-2 sm:flex-row sm:items-end">
                <div className="grid gap-1">
                  <Label htmlFor="txn-description" className="text-xs">
                    Назначение
                  </Label>
                  <Input
                    id="txn-description"
                    value={txnDescription}
                    onChange={(event) => setTxnDescription(event.target.value)}
                    placeholder="Оплата встречи"
                    className="sm:w-52"
                  />
                </div>
                <div className="grid gap-1">
                  <Label htmlFor="txn-amount" className="text-xs">
                    Сумма
                  </Label>
                  <Input
                    id="txn-amount"
                    value={txnAmount}
                    onChange={(event) => setTxnAmount(event.target.value)}
                    placeholder="5000"
                    inputMode="decimal"
                    className="sm:w-28"
                  />
                </div>
                <Button type="submit" disabled={pending} className="gap-1.5">
                  <Plus className="h-4 w-4" /> Добавить
                </Button>
              </form>
            </div>
          </div>

          <div className="glass rounded-2xl p-5">
            <h3 className="mb-4 font-headline text-base font-semibold">История платежей</h3>
            {transactions.length === 0 ? (
              <p className="py-6 text-center text-sm text-muted-foreground">Платежей пока нет.</p>
            ) : (
              <ul className="space-y-2">
                {[...transactions]
                  .sort((a, b) => b.date.localeCompare(a.date))
                  .map((txn) => (
                    <li key={txn.id} className="flex items-center justify-between rounded-xl bg-white/[0.03] px-4 py-3">
                      <div>
                        <p className="text-sm">{txn.description}</p>
                        <p className="text-xs text-muted-foreground">{formatDate(txn.date)}</p>
                      </div>
                      <span
                        className={cn(
                          'font-headline text-sm font-semibold',
                          txn.amount > 0 ? 'text-emerald-300' : 'text-rose-300'
                        )}
                      >
                        {formatMoney(txn.amount, txn.currency)}
                      </span>
                    </li>
                  ))}
              </ul>
            )}
          </div>
        </TabsContent>

        <TabsContent value="documents" className="mt-4">
          <div className="glass rounded-2xl p-5">
            <div className="mb-4 flex items-center justify-between gap-2">
              <h3 className="font-headline text-base font-semibold">Документы</h3>
              <Button asChild size="sm" variant="secondary" className="rounded-xl">
                <Link href={`/documents/generate?clientId=${client.id}`}>
                  <Plus className="h-3.5 w-3.5" /> Создать
                </Link>
              </Button>
            </div>
            {documents.length === 0 ? (
              <p className="py-6 text-center text-sm text-muted-foreground">Документов пока нет.</p>
            ) : (
              <ul className="space-y-2">
                {documents.map((document) => (
                  <li key={document.id} className="flex items-center gap-3 rounded-xl bg-white/[0.03] px-4 py-3">
                    <div className="min-w-0 flex-1">
                      <Link href={`/documents/${document.id}`} className="block truncate text-sm font-medium hover:text-primary">
                        {document.title}
                      </Link>
                      <p className="text-xs text-muted-foreground">
                        {document.number} · {formatDate(document.createdAt)}
                      </p>
                    </div>
                    <span className="rounded-full bg-white/[0.06] px-2 py-0.5 text-[11px] text-muted-foreground">
                      {DOC_STATUS_LABELS[document.status]}
                    </span>
                    <span className="hidden text-sm font-medium sm:block">
                      {document.amount ? formatMoney(document.amount) : '—'}
                    </span>
                    <Button variant="ghost" size="icon" asChild className="h-8 w-8">
                      <Link href={`/documents/${document.id}?print=1`} target="_blank">
                        <Download className="h-3.5 w-3.5" />
                      </Link>
                    </Button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </TabsContent>

        <TabsContent value="history" className="mt-4 space-y-4">
          <div className="glass rounded-2xl p-5">
            <h3 className="mb-3 font-headline text-base font-semibold">Добавить запись</h3>
            <form onSubmit={addNote} className="flex flex-col gap-2 sm:flex-row">
              <Select value={noteKind} onValueChange={(value) => setNoteKind(value as InteractionKind)}>
                <SelectTrigger className="sm:w-40">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {(Object.keys(KIND_LABELS) as InteractionKind[]).map((kind) => (
                    <SelectItem key={kind} value={kind}>
                      {KIND_LABELS[kind]}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Textarea
                value={note}
                onChange={(event) => setNote(event.target.value)}
                placeholder="Что произошло, о чём договорились"
                rows={1}
                className="min-h-10 flex-1 bg-background/40"
              />
              <Button type="submit" disabled={pending} className="gap-1.5">
                <Plus className="h-4 w-4" /> Добавить
              </Button>
            </form>
          </div>

          <div className="glass rounded-2xl p-5">
            <ul className="space-y-2">
              {[...interactions]
                .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
                .map((item) => (
                  <li key={item.id} className="rounded-xl bg-white/[0.03] px-4 py-3">
                    <div className="mb-1 flex flex-wrap items-center gap-2 text-[11px] text-muted-foreground">
                      <span className="rounded-full bg-white/[0.06] px-2 py-0.5">{KIND_LABELS[item.kind]}</span>
                      <span>{formatDateTime(item.createdAt)}</span>
                      <span>{item.author === 'client' ? client.name : 'специалист'}</span>
                    </div>
                    <p className="text-sm leading-relaxed">{item.summary}</p>
                  </li>
                ))}
            </ul>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}

function AppointmentRow({ appointment, highlight = false }: { appointment: Appointment; highlight?: boolean }) {
  return (
    <li
      className={cn(
        'flex flex-col gap-3 rounded-xl border border-white/5 bg-white/[0.03] px-4 py-3 transition-colors sm:flex-row sm:items-center',
        highlight && 'border-primary/25 bg-primary/[0.07]'
      )}
    >
      <div className="flex w-20 shrink-0 flex-col items-start">
        <span className="font-headline text-sm font-semibold">{formatTime(appointment.startsAt)}</span>
        <span className="text-[11px] text-muted-foreground">{formatDayMonth(appointment.startsAt)}</span>
      </div>
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-medium">{appointment.serviceName}</p>
        <p className="text-xs text-muted-foreground">
          {appointment.durationMin} мин · {formatMoney(appointment.price)} · {relativeDay(appointment.startsAt)}
        </p>
      </div>
      <span className={cn('rounded-full px-2 py-0.5 text-[11px]', statusStyles[appointment.status])}>
        {APPOINTMENT_STATUS_LABELS[appointment.status]}
      </span>
      <AppointmentActions appointmentId={appointment.id} status={appointment.status} compact />
      {appointment.status === 'done' && (
        <span className="hidden items-center gap-1 text-[11px] text-emerald-300 sm:flex">
          <Sparkles className="h-3 w-3" /> оплачено
        </span>
      )}
    </li>
  );
}
