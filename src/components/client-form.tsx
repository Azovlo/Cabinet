'use client';

import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { createClientAction, updateClientAction } from '@/lib/actions/clients';
import { CLIENT_STATUS_LABELS } from '@/lib/format';
import type { Client, ClientStatus } from '@/lib/types';

interface Props {
  initial?: Client;
}

export function ClientForm({ initial }: Props) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [form, setForm] = useState({
    name: initial?.name ?? '',
    contact: initial?.contact ?? '',
    email: initial?.email ?? '',
    phone: initial?.phone ?? '',
    website: initial?.website ?? '',
    inn: initial?.inn ?? '',
    address: initial?.address ?? '',
    status: (initial?.status ?? 'lead') as ClientStatus,
    bio: initial?.bio ?? '',
  });

  const set = (field: keyof typeof form) => (event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
    setForm((prev) => ({ ...prev, [field]: event.target.value }));

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    setError(null);
    startTransition(async () => {
      const result = initial
        ? await updateClientAction(initial.id, form)
        : await createClientAction(form);
      if (!result.ok) {
        setError(result.error ?? 'Не удалось сохранить клиента');
        return;
      }
      router.push(`/clients/${result.id}`);
      router.refresh();
    });
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>{initial ? 'Данные клиента' : 'Информация о клиенте'}</CardTitle>
        <CardDescription>
          {initial
            ? 'Изменения сразу попадут в карточку клиента и в новые документы.'
            : 'Заполните карточку — данные используются при генерации документов.'}
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={submit} className="grid gap-6">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="grid gap-2">
              <Label htmlFor="client-name">Название клиента</Label>
              <Input id="client-name" value={form.name} onChange={set('name')} placeholder="ООО «Пример»" required />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="contact-person">Контактное лицо</Label>
              <Input id="contact-person" value={form.contact} onChange={set('contact')} placeholder="Иван Иванов" required />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="grid gap-2">
              <Label htmlFor="email">Email</Label>
              <Input id="email" type="email" value={form.email} onChange={set('email')} placeholder="client@example.ru" required />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="phone">Телефон</Label>
              <Input id="phone" type="tel" value={form.phone} onChange={set('phone')} placeholder="+7 (495) 000-00-00" required />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="grid gap-2">
              <Label htmlFor="inn">ИНН</Label>
              <Input id="inn" value={form.inn} onChange={set('inn')} placeholder="10 или 12 цифр" />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="website">Сайт</Label>
              <Input id="website" value={form.website} onChange={set('website')} placeholder="example.ru" />
            </div>
          </div>

          <div className="grid gap-2">
            <Label htmlFor="address">Юридический адрес</Label>
            <Input id="address" value={form.address} onChange={set('address')} placeholder="Индекс, город, улица, дом" />
          </div>

          <div className="grid gap-2">
            <Label htmlFor="status">Статус</Label>
            <Select value={form.status} onValueChange={(value) => setForm((prev) => ({ ...prev, status: value as ClientStatus }))}>
              <SelectTrigger id="status" className="w-full sm:w-64">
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
            <Label htmlFor="bio">Описание клиента и задачи</Label>
            <Textarea
              id="bio"
              value={form.bio}
              onChange={set('bio')}
              rows={5}
              placeholder="Чем занимается клиент, что нужно сделать, объём работ…"
            />
          </div>

          {error && (
            <Alert variant="destructive">
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}

          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => router.back()} disabled={pending}>
              Отмена
            </Button>
            <Button type="submit" disabled={pending}>
              {pending ? 'Сохраняем…' : initial ? 'Сохранить изменения' : 'Сохранить клиента'}
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
