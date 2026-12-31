'use client';

import { useEffect, useMemo, useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { Lightbulb, Sparkles, Wand2 } from 'lucide-react';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { getDocumentSuggestionsAction, createDocumentAction } from '@/lib/actions/documents';
import { assistantNotes, type FieldSuggestion } from '@/lib/assistant';
import { TEMPLATES, getTemplate, renderTemplate } from '@/lib/templates';
import type { Client, Company, TemplateId } from '@/lib/types';

interface Props {
  clients: Client[];
  company: Company;
  initialClientId?: string;
  previewNumbers: Record<string, string>;
}

function isoDate(offsetDays: number) {
  const date = new Date();
  date.setDate(date.getDate() + offsetDays);
  return date.toISOString().slice(0, 10);
}

export function DocumentGenerator({ clients, company, initialClientId, previewNumbers }: Props) {
  const router = useRouter();
  const [template, setTemplate] = useState<TemplateId>('contract');
  const [clientId, setClientId] = useState(initialClientId ?? clients[0]?.id ?? '');
  const [amount, setAmount] = useState('0');
  const [amountTouched, setAmountTouched] = useState(false);
  const [dueDate, setDueDate] = useState(isoDate(14));
  const [notes, setNotes] = useState('');
  const [suggestions, setSuggestions] = useState<FieldSuggestion[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [loadingHints, setLoadingHints] = useState(false);
  const [saving, startSaving] = useTransition();

  const client = clients.find((item) => item.id === clientId);
  const meta = getTemplate(template);

  const [title, setTitle] = useState('');
  const autoTitle = client ? `${meta.label}: ${client.name}` : meta.label;
  const effectiveTitle = title.trim() ? title : autoTitle;

  useEffect(() => {
    let cancelled = false;
    if (!clientId) return;
    setLoadingHints(true);
    getDocumentSuggestionsAction(clientId, template)
      .then((result) => {
        if (cancelled) return;
        setSuggestions(result.suggestions);
        if (!amountTouched) setAmount(String(result.estimate));
      })
      .catch(() => setSuggestions([]))
      .finally(() => {
        if (!cancelled) setLoadingHints(false);
      });
    return () => {
      cancelled = true;
    };
  }, [clientId, template, amountTouched]);

  const preview = useMemo(() => {
    if (!client) return 'Выберите клиента, чтобы увидеть предпросмотр.';
    return renderTemplate({
      template,
      client,
      company,
      amount: Number(amount) || 0,
      number: previewNumbers[template] ?? meta.prefix,
      date: new Date().toISOString(),
      dueDate: new Date(dueDate).toISOString(),
      notes,
    });
  }, [client, company, template, amount, dueDate, notes, meta.prefix, previewNumbers]);

  const applyHints = () => {
    const text = assistantNotes(suggestions);
    setNotes(text);
  };

  const save = () => {
    setError(null);
    if (!clientId) {
      setError('Выберите клиента');
      return;
    }
    startSaving(async () => {
      const result = await createDocumentAction({
        clientId,
        template,
        title: effectiveTitle,
        amount: Number(amount) || 0,
        dueDate,
        notes,
      });
      if (!result.ok || !result.id) {
        setError(result.error ?? 'Не удалось создать документ');
        return;
      }
      router.push(`/documents/${result.id}`);
      router.refresh();
    });
  };

  return (
    <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
      <div className="flex flex-col gap-4">
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base">Шаблон</CardTitle>
            <CardDescription>Документы формируются с вашими реквизитами из профиля.</CardDescription>
          </CardHeader>
          <CardContent className="grid gap-2 sm:grid-cols-2">
            {TEMPLATES.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setTemplate(item.id)}
                className={`rounded-lg border p-3 text-left transition-colors ${
                  template === item.id ? 'border-primary bg-primary/10' : 'hover:bg-accent'
                }`}
              >
                <div className="text-sm font-medium">{item.label}</div>
                <div className="mt-1 text-xs text-muted-foreground">{item.description}</div>
              </button>
            ))}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base">Параметры</CardTitle>
          </CardHeader>
          <CardContent className="grid gap-4">
            <div className="grid gap-2">
              <Label htmlFor="client">Клиент</Label>
              <Select value={clientId} onValueChange={setClientId}>
                <SelectTrigger id="client">
                  <SelectValue placeholder="Выберите клиента" />
                </SelectTrigger>
                <SelectContent>
                  {clients.map((item) => (
                    <SelectItem key={item.id} value={item.id}>
                      {item.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="grid gap-2">
              <Label htmlFor="title">Название документа</Label>
              <Input
                id="title"
                value={title}
                onChange={(event) => setTitle(event.target.value)}
                placeholder={autoTitle}
              />
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="grid gap-2">
                <Label htmlFor="amount">Сумма, ₽</Label>
                <Input
                  id="amount"
                  value={amount}
                  inputMode="decimal"
                  onChange={(event) => {
                    setAmountTouched(true);
                    setAmount(event.target.value);
                  }}
                />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="due">Срок</Label>
                <Input id="due" type="date" value={dueDate} onChange={(event) => setDueDate(event.target.value)} />
              </div>
            </div>

            <div className="grid gap-2">
              <Label htmlFor="notes">Дополнительные условия (необязательно)</Label>
              <Textarea
                id="notes"
                rows={3}
                value={notes}
                onChange={(event) => setNotes(event.target.value)}
                placeholder="Например: оплата до встречи, скидка на пакет из 5 встреч"
              />
            </div>

            {error && (
              <Alert variant="destructive">
                <AlertDescription>{error}</AlertDescription>
              </Alert>
            )}

            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => setNotes('')}>
                Очистить условия
              </Button>
              <Button onClick={save} disabled={saving}>
                <Sparkles className="mr-2 h-4 w-4" />
                {saving ? 'Сохраняем…' : 'Создать документ'}
              </Button>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between gap-2">
              <div>
                <CardTitle className="flex items-center gap-2 text-base">
                  <Lightbulb className="h-4 w-4 text-primary" />
                  Подсказки
                </CardTitle>
                <CardDescription>Что стоит включить в документ по этому клиенту.</CardDescription>
              </div>
              <Button variant="secondary" size="sm" onClick={applyHints} disabled={!suggestions.length}>
                <Wand2 className="mr-2 h-4 w-4" />
                Применить
              </Button>
            </div>
          </CardHeader>
          <CardContent className="grid gap-2">
            {loadingHints && <p className="text-sm text-muted-foreground">Анализируем карточку клиента…</p>}
            {!loadingHints && suggestions.length === 0 && (
              <p className="text-sm text-muted-foreground">Нет данных для подсказок.</p>
            )}
            {suggestions.map((suggestion) => (
              <div key={suggestion.field} className="rounded-lg border p-3">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge variant={suggestion.include ? 'default' : 'outline'}>
                    {suggestion.include ? 'Включить' : 'Не включать'}
                  </Badge>
                  <span className="text-sm font-medium">{suggestion.label}</span>
                </div>
                <p className="mt-1 text-xs text-muted-foreground">{suggestion.reason}</p>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>

      <Card className="h-fit lg:sticky lg:top-4">
        <CardHeader className="pb-3">
          <CardTitle className="text-base">Предпросмотр</CardTitle>
          <CardDescription>Номер присваивается при сохранении.</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="max-h-[70vh] overflow-y-auto rounded-md bg-white p-6 text-black shadow-inner">
            <pre className="whitespace-pre-wrap font-sans text-[13px] leading-relaxed">{preview}</pre>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
