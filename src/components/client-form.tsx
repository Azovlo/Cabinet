'use client';

import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { Cake, Sparkles } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useToast } from '@/hooks/use-toast';
import { createClientAction, updateClientAction } from '@/lib/actions/clients';
import { CLIENT_SOURCE_LABELS, CLIENT_STATUS_LABELS } from '@/lib/format';
import type { Client, ClientSource, ClientStatus } from '@/lib/types';

interface Props {
  initial?: Client;
}

export function ClientForm({ initial }: Props) {
  const router = useRouter();
  const { toast } = useToast();
  const [pending, startTransition] = useTransition();
  const [form, setForm] = useState({
    name: initial?.name ?? '',
    phone: initial?.phone ?? '',
    email: initial?.email ?? '',
    telegram: initial?.telegram ?? '',
    birthDate: initial?.birthDate ?? '',
    source: (initial?.source ?? 'recommendation') as ClientSource,
    tags: initial?.tags.join(', ') ?? '',
    status: (initial?.status ?? 'lead') as ClientStatus,
    note: initial?.note ?? '',
    whatsappOptOut: initial?.whatsappOptOut ?? false,
  });

  const set = (field: keyof typeof form) => (event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
    setForm((prev) => ({ ...prev, [field]: event.target.value }));

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    startTransition(async () => {
      const result = initial ? await updateClientAction(initial.id, form) : await createClientAction(form);
      if (!result.ok) {
        toast({ title: 'Не сохранилось', description: result.error, variant: 'destructive' });
        return;
      }
      toast({ title: initial ? 'Карточка обновлена' : 'Клиент добавлен' });
      router.push(`/clients/${result.id}`);
      router.refresh();
    });
  };

  return (
    <form onSubmit={submit} className="grid gap-8 lg:grid-cols-[1.6fr_1fr]">
      <div className="space-y-6">
        <section className="glass rounded-2xl p-6">
          <h2 className="font-headline text-lg font-semibold">Кто этот человек</h2>
          <p className="mt-1 text-sm text-muted-foreground">Имя и контакты — то, что вы видите в списке и в напоминаниях.</p>

          <div className="mt-5 grid gap-4 sm:grid-cols-2">
            <div className="grid gap-2 sm:col-span-2">
              <Label htmlFor="name">Имя и фамилия</Label>
              <Input id="name" value={form.name} onChange={set('name')} placeholder="Анна Ковалёва" required />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="phone">Телефон</Label>
              <Input id="phone" type="tel" value={form.phone} onChange={set('phone')} placeholder="+7 (916) 000-00-00" required />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="telegram">Telegram</Label>
              <Input id="telegram" value={form.telegram} onChange={set('telegram')} placeholder="@nickname" />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="email">Email</Label>
              <Input id="email" type="email" value={form.email} onChange={set('email')} placeholder="client@mail.ru" />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="birthDate" className="flex items-center gap-1.5">
                <Cake className="h-3.5 w-3.5" /> День рождения
              </Label>
              <Input id="birthDate" type="date" value={form.birthDate} onChange={set('birthDate')} />
            </div>
          </div>
        </section>

        <section className="glass rounded-2xl p-6">
          <h2 className="font-headline text-lg font-semibold">Контекст</h2>
          <p className="mt-1 text-sm text-muted-foreground">Зачем пришёл, на чём сфокусированы встречи.</p>

          <div className="mt-5 grid gap-4">
            <div className="grid gap-2">
              <Label htmlFor="note">Запрос и заметки</Label>
              <Textarea
                id="note"
                rows={5}
                value={form.note}
                onChange={set('note')}
                placeholder="С чем работает, что важно помнить, о чём договорились"
              />
            </div>
            <label className="flex items-start gap-3 rounded-xl border border-white/10 bg-black/20 p-3">
              <input
                type="checkbox"
                checked={form.whatsappOptOut}
                onChange={(event) => setForm((prev) => ({ ...prev, whatsappOptOut: event.target.checked }))}
                className="mt-0.5 h-4 w-4 accent-violet-500"
              />
              <span className="text-sm">
                Не отправлять рассылки в WhatsApp
                <span className="mt-0.5 block text-xs text-muted-foreground">
                  Клиент попросил не писать — он будет исключён из всех рассылок.
                </span>
              </span>
            </label>

            <div className="grid gap-2">
              <Label htmlFor="tags">Теги</Label>
              <Input id="tags" value={form.tags} onChange={set('tags')} placeholder="постоянная, онлайн, пакет" />
              <p className="text-xs text-muted-foreground">Через запятую. По тегам можно фильтровать список.</p>
            </div>
          </div>
        </section>
      </div>

      <aside className="space-y-6">
        <section className="glass rounded-2xl p-6">
          <h2 className="font-headline text-lg font-semibold">Статус</h2>
          <div className="mt-4 grid gap-4">
            <div className="grid gap-2">
              <Label>Где сейчас</Label>
              <Select value={form.status} onValueChange={(value) => setForm((prev) => ({ ...prev, status: value as ClientStatus }))}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {(Object.keys(CLIENT_STATUS_LABELS) as ClientStatus[]).map((status) => (
                    <SelectItem key={status} value={status}>
                      {CLIENT_STATUS_LABELS[status]}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="grid gap-2">
              <Label>Откуда пришёл</Label>
              <Select value={form.source} onValueChange={(value) => setForm((prev) => ({ ...prev, source: value as ClientSource }))}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {(Object.keys(CLIENT_SOURCE_LABELS) as ClientSource[]).map((source) => (
                    <SelectItem key={source} value={source}>
                      {CLIENT_SOURCE_LABELS[source]}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
        </section>

        <section className="gradient-border rounded-2xl bg-white/[0.03] p-6">
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <Sparkles className="h-4 w-4 text-primary" />
            Подсказка
          </div>
          <p className="mt-2 text-sm leading-relaxed">
            День рождения попадёт в виджет «Скоро праздник» — сможете поздравить вовремя и напомнить о себе без
            навязчивости.
          </p>
        </section>

        <div className="flex gap-2">
          <Button type="button" variant="ghost" className="flex-1" onClick={() => router.back()} disabled={pending}>
            Отмена
          </Button>
          <Button type="submit" className="flex-1" disabled={pending}>
            {pending ? 'Сохраняем…' : initial ? 'Сохранить' : 'Добавить клиента'}
          </Button>
        </div>
      </aside>
    </form>
  );
}
