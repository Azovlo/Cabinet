'use client';

import { useMemo, useRef, useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { FileUp, Upload, UserPlus } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Textarea } from '@/components/ui/textarea';
import { useToast } from '@/hooks/use-toast';
import { importContactsAction } from '@/lib/actions/import';
import { parseContactsCsv } from '@/lib/csv';
import { CLIENT_SOURCE_LABELS } from '@/lib/format';
import { isValidPhone, normalizePhone } from '@/lib/whatsapp';
import type { ClientSource } from '@/lib/types';

interface Props {
  existingPhones: string[];
}

const SAMPLE = `Анна Ковалёва; +7 (916) 204-55-31; постоянная
Марина Одинцова; 89037710488; онлайн, пакет
+7 921 555-11-22`;

export function ClientImport({ existingPhones }: Props) {
  const router = useRouter();
  const { toast } = useToast();
  const [pending, startTransition] = useTransition();
  const fileRef = useRef<HTMLInputElement>(null);
  const [raw, setRaw] = useState('');
  const [source, setSource] = useState<ClientSource>('other');
  const [status, setStatus] = useState<'active' | 'lead' | 'paused'>('lead');

  const existing = useMemo(() => new Set(existingPhones), [existingPhones]);

  const rows = useMemo(
    () =>
      parseContactsCsv(raw).map((row) => {
        const phone = normalizePhone(row.phone);
        const state: 'ok' | 'invalid' | 'duplicate' = !isValidPhone(phone)
          ? 'invalid'
          : existing.has(phone)
            ? 'duplicate'
            : 'ok';
        return { ...row, rawPhone: row.phone, phone, state };
      }),
    [raw, existing]
  );

  const valid = rows.filter((row) => row.state === 'ok');
  const invalid = rows.filter((row) => row.state === 'invalid').length;
  const duplicates = rows.filter((row) => row.state === 'duplicate').length;

  const readFile = async (file?: File | null) => {
    if (!file) return;
    setRaw(await file.text());
  };

  const submit = () => {
    startTransition(async () => {
      const result = await importContactsAction(
        valid.map((row) => ({ name: row.name, phone: row.phone, tags: row.tags, note: row.note })),
        { source, status }
      );
      if (!result.ok) {
        toast({ title: 'Импорт не прошёл', description: result.error, variant: 'destructive' });
        return;
      }
      toast({
        title: `Добавлено ${result.created}`,
        description: result.skipped ? `Пропущено ${result.skipped}: дубли или некорректные номера` : undefined,
      });
      setRaw('');
      router.refresh();
    });
  };

  return (
    <div className="grid gap-6 lg:grid-cols-[1.6fr_1fr]">
      <div className="space-y-6">
        <section className="glass rounded-2xl p-6">
          <div className="flex items-center gap-2">
            <FileUp className="h-4 w-4 text-muted-foreground" />
            <h2 className="font-headline text-lg font-semibold">Вставьте базу номеров</h2>
          </div>
          <p className="mt-1 text-sm text-muted-foreground">
            Формат: <code className="text-foreground/80">Имя; телефон; теги</code>. Разделитель — точка с запятой,
            запятая или табуляция. Заголовок необязателен, можно вставить и просто список номеров.
          </p>

          <div className="mt-4 flex flex-wrap items-center gap-2">
            <input
              ref={fileRef}
              type="file"
              accept=".csv,.txt,text/csv,text/plain"
              className="hidden"
              onChange={(event) => readFile(event.target.files?.[0])}
            />
            <Button type="button" variant="outline" className="border-white/10 bg-white/5" onClick={() => fileRef.current?.click()}>
              <Upload className="mr-2 h-4 w-4" /> Выбрать CSV
            </Button>
            <Button type="button" variant="ghost" className="text-muted-foreground" onClick={() => setRaw(SAMPLE)}>
              Подставить пример
            </Button>
          </div>

          <div className="mt-4 grid gap-2">
            <Label htmlFor="contacts">Строки</Label>
            <Textarea
              id="contacts"
              rows={10}
              value={raw}
              onChange={(event) => setRaw(event.target.value)}
              placeholder={SAMPLE}
              className="font-mono text-xs"
            />
          </div>

          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <div className="grid gap-2">
              <Label>Источник клиентов</Label>
              <Select value={source} onValueChange={(value) => setSource(value as ClientSource)}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {Object.entries(CLIENT_SOURCE_LABELS).map(([value, label]) => (
                    <SelectItem key={value} value={value}>
                      {label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="grid gap-2">
              <Label>Статус после импорта</Label>
              <Select value={status} onValueChange={(value) => setStatus(value as 'active' | 'lead' | 'paused')}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="lead">Новый</SelectItem>
                  <SelectItem value="active">В работе</SelectItem>
                  <SelectItem value="paused">Пауза</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </section>
      </div>

      <aside className="space-y-4 lg:sticky lg:top-6 lg:self-start">
        <section className="glass rounded-2xl p-6">
          <h2 className="font-headline text-lg font-semibold">Что получится</h2>
          <dl className="mt-4 space-y-2 text-sm">
            <div className="flex justify-between">
              <dt className="text-muted-foreground">Строк распознано</dt>
              <dd>{rows.length}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-muted-foreground">Готовы к импорту</dt>
              <dd className="font-medium text-emerald-200">{valid.length}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-muted-foreground">Уже есть в базе</dt>
              <dd>{duplicates}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-muted-foreground">Некорректный номер</dt>
              <dd>{invalid}</dd>
            </div>
          </dl>
          <Button className="mt-5 w-full" onClick={submit} disabled={pending || valid.length === 0}>
            <UserPlus className="mr-2 h-4 w-4" />
            {pending ? 'Импортируем…' : `Импортировать ${valid.length}`}
          </Button>
          <p className="mt-3 text-xs text-muted-foreground">
            Номера приводятся к формату +7XXXXXXXXXX. Дубли по номеру не создаются, тег «импорт» добавляется
            автоматически.
          </p>
        </section>
      </aside>

      <section className="glass overflow-hidden rounded-2xl lg:col-span-2">
        <div className="flex items-center justify-between border-b border-white/5 px-5 py-4">
          <h2 className="font-headline text-base font-semibold">Предпросмотр</h2>
          <span className="text-xs text-muted-foreground">{rows.length} строк</span>
        </div>
        {rows.length === 0 ? (
          <p className="px-5 py-10 text-center text-sm text-muted-foreground">
            Вставьте строки или выберите CSV — здесь появится разбор с нормализованными номерами.
          </p>
        ) : (
          <Table>
            <TableHeader>
              <TableRow className="border-white/5 hover:bg-transparent">
                <TableHead>Имя</TableHead>
                <TableHead>Было</TableHead>
                <TableHead>Станет</TableHead>
                <TableHead>Теги</TableHead>
                <TableHead>Статус</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.slice(0, 50).map((row, index) => (
                <TableRow key={`${row.phone}-${index}`} className="border-white/5">
                  <TableCell className="text-sm">{row.name || '—'}</TableCell>
                  <TableCell className="text-xs text-muted-foreground">{row.rawPhone || '—'}</TableCell>
                  <TableCell className="text-sm">{row.phone || '—'}</TableCell>
                  <TableCell className="text-xs text-muted-foreground">{row.tags || '—'}</TableCell>
                  <TableCell>
                    {row.state === 'ok' ? (
                      <Badge variant="outline" className="border-emerald-400/25 bg-emerald-500/10 text-[11px] text-emerald-200">
                        добавим
                      </Badge>
                    ) : row.state === 'duplicate' ? (
                      <Badge variant="outline" className="border-white/10 bg-white/5 text-[11px] text-muted-foreground">
                        уже в базе
                      </Badge>
                    ) : (
                      <Badge variant="outline" className="border-rose-400/25 bg-rose-500/10 text-[11px] text-rose-200">
                        номер не распознан
                      </Badge>
                    )}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </section>
    </div>
  );
}
