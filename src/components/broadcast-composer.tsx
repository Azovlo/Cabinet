'use client';

import { useMemo, useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { AlertTriangle, ArrowRight, Check, MessageCircle, Search, Send, Sparkles, Users } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { useToast } from '@/hooks/use-toast';
import { createBroadcastAction } from '@/lib/actions/broadcasts';
import { CLIENT_STATUS_LABELS } from '@/lib/format';
import {
  BROADCAST_PRESETS,
  MESSAGE_VARIABLES,
  isQuietHour,
  prepareRecipients,
  renderMessage,
  waLink,
  type BroadcastAudience,
} from '@/lib/whatsapp';
import type { Client, ClientStatus, WhatsAppSettings } from '@/lib/types';

interface Props {
  clients: Client[];
  tags: string[];
  settings: WhatsAppSettings;
  config: { mode: string; label: string; automatic: boolean; ready: boolean; reason: string };
}

const STATUSES: ClientStatus[] = ['active', 'lead', 'paused'];

export function BroadcastComposer({ clients, tags, settings, config }: Props) {
  const router = useRouter();
  const { toast } = useToast();
  const [pending, startTransition] = useTransition();

  const [title, setTitle] = useState('');
  const [body, setBody] = useState<string>(BROADCAST_PRESETS[0].text);
  const [statuses, setStatuses] = useState<ClientStatus[]>(['active']);
  const [selectedTags, setSelectedTags] = useState<string[]>([]);
  const [manual, setManual] = useState<Set<string> | null>(null);
  const [search, setSearch] = useState('');

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase();
    return clients.filter((client) => {
      if (statuses.length && !statuses.includes(client.status)) return false;
      if (selectedTags.length && !selectedTags.some((tag) => client.tags.includes(tag))) return false;
      if (!query) return true;
      return [client.name, client.phone, client.email, client.tags.join(' ')].join(' ').toLowerCase().includes(query);
    });
  }, [clients, statuses, selectedTags, search]);

  const audience: BroadcastAudience = useMemo(
    () =>
      manual
        ? { statuses: [], tags: [], sources: [], clientIds: Array.from(manual) }
        : { statuses, tags: selectedTags, sources: [], clientIds: [] },
    [manual, statuses, selectedTags]
  );

  const prepared = useMemo(
    () => prepareRecipients(clients, audience, body, { signature: settings.signature }),
    [clients, audience, body, settings.signature]
  );

  const ready = prepared.filter((row) => row.status === 'pending');
  const skipped = prepared.filter((row) => row.status === 'skipped');
  const optedOut = skipped.filter((row) => row.skipReason === 'opt_out').length;
  const noPhone = skipped.filter((row) => row.skipReason === 'no_phone').length;
  const duplicates = skipped.filter((row) => row.skipReason === 'duplicate').length;
  const quiet = isQuietHour(new Date(), settings.quietFrom, settings.quietTo);

  const toggleStatus = (status: ClientStatus) => {
    setManual(null);
    setStatuses((prev) => (prev.includes(status) ? prev.filter((item) => item !== status) : [...prev, status]));
  };

  const toggleTag = (tag: string) => {
    setManual(null);
    setSelectedTags((prev) => (prev.includes(tag) ? prev.filter((item) => item !== tag) : [...prev, tag]));
  };

  const toggleClient = (clientId: string) => {
    setManual((prev) => {
      const base = new Set(prev ?? filtered.map((client) => client.id));
      if (base.has(clientId)) base.delete(clientId);
      else base.add(clientId);
      return base;
    });
  };

  const selectAllFiltered = () => setManual(null);
  const clearSelection = () => {
    setManual(new Set());
  };

  const isChecked = (clientId: string) => (manual ? manual.has(clientId) : true);

  const submit = () => {
    startTransition(async () => {
      const result = await createBroadcastAction({
        title: title.trim() || `Рассылка ${new Date().toLocaleDateString('ru-RU')}`,
        body,
        audience,
      });
      if (!result.ok || !result.id) {
        toast({ title: 'Рассылка не создана', description: result.error, variant: 'destructive' });
        return;
      }
      toast({ title: 'Рассылка готова', description: `${ready.length} получателей` });
      router.push(`/broadcasts/${result.id}`);
      router.refresh();
    });
  };

  return (
    <div className="grid gap-6 lg:grid-cols-[1.55fr_1fr]">
      <div className="space-y-6">
        <section className="glass fade-up rounded-2xl p-6">
          <div className="flex items-center gap-2">
            <Users className="h-4 w-4 text-muted-foreground" />
            <h2 className="font-headline text-lg font-semibold">Кому отправляем</h2>
          </div>

          <div className="mt-4 flex flex-wrap gap-2">
            {STATUSES.map((status) => (
              <button
                key={status}
                type="button"
                onClick={() => toggleStatus(status)}
                className={
                  statuses.includes(status)
                    ? 'rounded-full border border-violet-400/40 bg-violet-500/20 px-3 py-1 text-xs text-violet-100'
                    : 'rounded-full border border-white/10 bg-white/5 px-3 py-1 text-xs text-muted-foreground hover:text-foreground'
                }
              >
                {CLIENT_STATUS_LABELS[status]}
              </button>
            ))}
            <span className="mx-1 h-6 w-px bg-white/10" />
            {tags.slice(0, 12).map((tag) => (
              <button
                key={tag}
                type="button"
                onClick={() => toggleTag(tag)}
                className={
                  selectedTags.includes(tag)
                    ? 'rounded-full border border-cyan-300/40 bg-cyan-400/15 px-3 py-1 text-xs text-cyan-100'
                    : 'rounded-full border border-white/10 bg-white/5 px-3 py-1 text-xs text-muted-foreground hover:text-foreground'
                }
              >
                {tag}
              </button>
            ))}
          </div>

          <div className="mt-4 flex flex-wrap items-center gap-2">
            <div className="relative min-w-[220px] flex-1">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Найти клиента по имени, номеру, тегу…"
                className="pl-9"
              />
            </div>
            <Button type="button" variant="outline" size="sm" className="border-white/10 bg-white/5" onClick={selectAllFiltered}>
              Все по фильтру ({filtered.length})
            </Button>
            <Button type="button" variant="ghost" size="sm" className="text-muted-foreground" onClick={clearSelection}>
              Снять выбор
            </Button>
          </div>

          <div className="mt-4 max-h-72 overflow-y-auto rounded-xl border border-white/5 bg-black/20">
            {filtered.length === 0 ? (
              <p className="px-4 py-8 text-center text-sm text-muted-foreground">Никого не нашли — ослабьте фильтры.</p>
            ) : (
              filtered.slice(0, 60).map((client) => {
                const checked = isChecked(client.id);
                return (
                  <label
                    key={client.id}
                    className="flex cursor-pointer items-center gap-3 border-b border-white/5 px-4 py-2.5 last:border-0 hover:bg-white/[0.03]"
                  >
                    <span
                      className={
                        checked
                          ? 'grid h-4 w-4 place-items-center rounded border border-violet-300/60 bg-violet-500/40 text-[10px] text-white'
                          : 'h-4 w-4 rounded border border-white/15'
                      }
                    >
                      {checked ? <Check className="h-3 w-3" /> : null}
                    </span>
                    <input
                      type="checkbox"
                      className="sr-only"
                      checked={checked}
                      onChange={() => toggleClient(client.id)}
                    />
                    <span className="flex-1 text-sm">{client.name}</span>
                    <span className="text-xs text-muted-foreground">{client.phone || 'нет номера'}</span>
                    {client.whatsappOptOut ? (
                      <Badge variant="outline" className="border-amber-400/30 bg-amber-500/10 text-[10px] text-amber-200">
                        отписался
                      </Badge>
                    ) : null}
                  </label>
                );
              })
            )}
            {filtered.length > 60 ? (
              <p className="px-4 py-2 text-xs text-muted-foreground">
                Показаны первые 60 из {filtered.length}. Остальные попадут в рассылку по фильтру.
              </p>
            ) : null}
          </div>
        </section>

        <section className="glass fade-up rounded-2xl p-6" style={{ animationDelay: '80ms' }}>
          <div className="flex items-center gap-2">
            <MessageCircle className="h-4 w-4 text-muted-foreground" />
            <h2 className="font-headline text-lg font-semibold">Что пишем</h2>
          </div>

          <div className="mt-4 grid gap-2">
            <Label htmlFor="broadcast-title">Название рассылки (для себя)</Label>
            <Input
              id="broadcast-title"
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              placeholder="Напоминание о встречах на неделе"
            />
          </div>

          <div className="mt-4 flex flex-wrap gap-2">
            {BROADCAST_PRESETS.map((preset) => (
              <button
                key={preset.id}
                type="button"
                onClick={() => setBody(preset.text)}
                className="rounded-full border border-white/10 bg-white/5 px-3 py-1 text-xs text-muted-foreground transition hover:border-violet-400/40 hover:text-foreground"
              >
                <Sparkles className="mr-1 inline h-3 w-3" />
                {preset.label}
              </button>
            ))}
          </div>

          <div className="mt-4 grid gap-2">
            <Label htmlFor="broadcast-body">Текст сообщения</Label>
            <Textarea
              id="broadcast-body"
              rows={6}
              value={body}
              onChange={(event) => setBody(event.target.value)}
              placeholder="Здравствуйте, {{имя}}! …"
            />
            <div className="flex flex-wrap gap-2">
              {MESSAGE_VARIABLES.map((variable) => (
                <button
                  key={variable.key}
                  type="button"
                  onClick={() => setBody((prev) => `${prev}${prev.endsWith(' ') ? '' : ' '}${variable.key}`)}
                  className="rounded-md border border-white/10 bg-black/20 px-2 py-1 text-[11px] text-muted-foreground hover:text-foreground"
                  title={variable.example}
                >
                  {variable.label}
                </button>
              ))}
            </div>
            <p className="text-xs text-muted-foreground">
              Подстановка: имя, полное имя, телефон, сегодняшняя дата. Подпись «{settings.signature || 'не задана'}»
              добавляется автоматически.
            </p>
          </div>
        </section>
      </div>

      <aside className="space-y-4 lg:sticky lg:top-6 lg:self-start">
        <section className="glass fade-up rounded-2xl p-6" style={{ animationDelay: '120ms' }}>
          <h2 className="font-headline text-lg font-semibold">Итого</h2>
          <dl className="mt-4 space-y-2 text-sm">
            <div className="flex justify-between">
              <dt className="text-muted-foreground">Готовы к отправке</dt>
              <dd className="font-medium text-emerald-200">{ready.length}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-muted-foreground">Отписались</dt>
              <dd>{optedOut}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-muted-foreground">Без корректного номера</dt>
              <dd>{noPhone}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-muted-foreground">Дубли номеров</dt>
              <dd>{duplicates}</dd>
            </div>
          </dl>

          <div className="mt-4 rounded-xl border border-white/5 bg-black/20 p-3">
            <p className="text-[11px] uppercase tracking-[0.14em] text-muted-foreground">Как отправим</p>
            <p className="mt-1 text-sm">{config.label}</p>
            <p className="mt-1 text-xs text-muted-foreground">
              {config.automatic
                ? 'Сообщения уйдут пачками с паузой между ними.'
                : 'Откроете WhatsApp по ссылке для каждого получателя — панель отметит отправку.'}
            </p>
          </div>

          {quiet ? (
            <p className="mt-4 flex items-start gap-2 rounded-xl border border-amber-400/25 bg-amber-500/10 p-3 text-xs text-amber-200">
              <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
              Сейчас тихие часы ({settings.quietFrom}:00–{settings.quietTo}:00). Клиенты могут не оценить
              сообщение ночью — лучше отложить.
            </p>
          ) : null}

          <Button className="mt-5 w-full" onClick={submit} disabled={pending || ready.length === 0}>
            <Send className="mr-2 h-4 w-4" />
            {pending ? 'Готовим…' : `Создать рассылку на ${ready.length}`}
          </Button>
          <Button asChild variant="ghost" className="mt-2 w-full text-muted-foreground">
            <Link href="/broadcasts">
              Отмена <ArrowRight className="ml-1 h-3.5 w-3.5" />
            </Link>
          </Button>
        </section>

        <section className="glass fade-up rounded-2xl p-6" style={{ animationDelay: '160ms' }}>
          <h2 className="font-headline text-base font-semibold">Предпросмотр</h2>
          <p className="mt-1 text-xs text-muted-foreground">Первые получатели — как они увидят сообщение.</p>
          <div className="mt-3 space-y-3">
            {ready.slice(0, 3).map((row) => {
              const client = clients.find((item) => item.id === row.clientId);
              const text = client ? renderMessage(body, client, { signature: settings.signature }) : row.text;
              return (
                <div key={row.clientId} className="rounded-xl border border-white/5 bg-black/20 p-3">
                  <div className="flex items-center justify-between text-xs text-muted-foreground">
                    <span>{row.name}</span>
                    <a
                      href={waLink(row.phone, text)}
                      target="_blank"
                      rel="noreferrer"
                      className="text-emerald-300 hover:underline"
                    >
                      WhatsApp ↗
                    </a>
                  </div>
                  <p className="mt-2 whitespace-pre-line text-sm">{text}</p>
                </div>
              );
            })}
            {ready.length === 0 ? (
              <p className="rounded-xl border border-dashed border-white/10 p-4 text-xs text-muted-foreground">
                Пока некого предпросматривать — выберите аудиторию и напишите текст.
              </p>
            ) : null}
          </div>
        </section>
      </aside>
    </div>
  );
}
