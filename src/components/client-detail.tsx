'use client';

import { useState, useTransition } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Download, Edit, Euro, Globe, Mail, Phone, Plus, Send, User as UserIcon } from 'lucide-react';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { addInteractionAction, addTransactionAction } from '@/lib/actions/clients';
import { CLIENT_STATUS_LABELS, DOC_STATUS_LABELS, formatDate, formatDateTime, formatMoney } from '@/lib/format';
import type { Client, DocumentRecord, Interaction, InteractionKind, Transaction } from '@/lib/types';

interface Props {
  client: Client;
  documents: DocumentRecord[];
  interactions: Interaction[];
  transactions: Transaction[];
  employees: { id: string; name: string }[];
}

const KIND_LABELS: Record<InteractionKind, string> = {
  message: 'Сообщение',
  note: 'Заметка',
  call: 'Звонок',
  meeting: 'Встреча',
  email: 'Письмо',
};

function initials(name: string) {
  return name
    .split(' ')
    .map((part) => part.charAt(0))
    .slice(0, 2)
    .join('')
    .toUpperCase();
}

export function ClientDetail({ client, documents, interactions, transactions, employees }: Props) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [message, setMessage] = useState('');
  const [txnDescription, setTxnDescription] = useState('');
  const [txnAmount, setTxnAmount] = useState('');
  const [noteKind, setNoteKind] = useState<InteractionKind>('note');
  const [note, setNote] = useState('');
  const [error, setError] = useState<string | null>(null);

  const balance = transactions.reduce((sum, txn) => sum + txn.amount, 0);
  const employeeName = (id: string | null) => employees.find((employee) => employee.id === id)?.name ?? 'Сотрудник';
  const messages = interactions.filter((item) => item.kind === 'message');

  const sendMessage = (event: React.FormEvent) => {
    event.preventDefault();
    if (!message.trim()) return;
    const text = message;
    setMessage('');
    setError(null);
    startTransition(async () => {
      const result = await addInteractionAction(client.id, text, 'message', 'employee');
      if (!result.ok) setError(result.error ?? 'Не удалось отправить');
      else router.refresh();
    });
  };

  const submitTransaction = (event: React.FormEvent) => {
    event.preventDefault();
    setError(null);
    startTransition(async () => {
      const result = await addTransactionAction(client.id, txnDescription, Number(txnAmount));
      if (!result.ok) {
        setError(result.error ?? 'Не удалось добавить операцию');
        return;
      }
      setTxnDescription('');
      setTxnAmount('');
      router.refresh();
    });
  };

  const submitNote = (event: React.FormEvent) => {
    event.preventDefault();
    if (!note.trim()) return;
    setError(null);
    startTransition(async () => {
      const result = await addInteractionAction(client.id, note, noteKind, 'employee');
      if (!result.ok) {
        setError(result.error ?? 'Не удалось сохранить');
        return;
      }
      setNote('');
      router.refresh();
    });
  };

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center gap-4">
        <Button variant="outline" asChild>
          <Link href="/clients">← К списку</Link>
        </Button>
        <h1 className="flex-1 truncate font-headline text-xl font-semibold tracking-tight">{client.name}</h1>
        <Button asChild>
          <Link href={`/clients/${client.id}/edit`}>
            <Edit className="mr-2 h-4 w-4" />
            Редактировать
          </Link>
        </Button>
      </div>

      <Card>
        <CardHeader>
          <div className="flex flex-col items-start gap-4 sm:flex-row">
            <Avatar className="h-20 w-20 border">
              <AvatarImage src="https://placehold.co/100x100.png" alt={client.name} />
              <AvatarFallback>{client.name.replace(/[«»]/g, '').charAt(0)}</AvatarFallback>
            </Avatar>
            <div className="flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <CardTitle className="font-headline text-2xl">{client.name}</CardTitle>
                <Badge variant={client.status === 'active' ? 'default' : client.status === 'lead' ? 'secondary' : 'outline'}>
                  {CLIENT_STATUS_LABELS[client.status]}
                </Badge>
              </div>
              <CardDescription className="mt-1">{client.bio || 'Описание не заполнено.'}</CardDescription>
              <div className="mt-3 flex flex-wrap gap-x-4 gap-y-2 text-sm text-muted-foreground">
                <span className="flex items-center gap-1.5">
                  <UserIcon className="h-4 w-4" />
                  {client.contact}
                </span>
                <span className="flex items-center gap-1.5">
                  <Mail className="h-4 w-4" />
                  <a href={`mailto:${client.email}`} className="hover:text-primary hover:underline">
                    {client.email}
                  </a>
                </span>
                <span className="flex items-center gap-1.5">
                  <Phone className="h-4 w-4" />
                  {client.phone}
                </span>
                {client.website && (
                  <span className="flex items-center gap-1.5">
                    <Globe className="h-4 w-4" />
                    <a
                      href={`https://${client.website}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="hover:text-primary hover:underline"
                    >
                      {client.website}
                    </a>
                  </span>
                )}
              </div>
              <div className="mt-3 flex flex-wrap gap-x-6 gap-y-1 text-xs text-muted-foreground">
                <span>ИНН: {client.inn || 'не заполнен'}</span>
                <span>Адрес: {client.address || 'не заполнен'}</span>
                <span>Добавлен: {formatDate(client.createdAt)}</span>
              </div>
            </div>
          </div>
        </CardHeader>
      </Card>

      {error && (
        <div className="rounded-md border border-destructive/50 bg-destructive/10 px-3 py-2 text-sm">{error}</div>
      )}

      <Tabs defaultValue="documents">
        <TabsList className="grid w-full grid-cols-2 sm:grid-cols-4">
          <TabsTrigger value="documents">Документы</TabsTrigger>
          <TabsTrigger value="balance">Баланс</TabsTrigger>
          <TabsTrigger value="chat">Чат</TabsTrigger>
          <TabsTrigger value="history">История</TabsTrigger>
        </TabsList>

        <TabsContent value="documents">
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between gap-2">
                <div>
                  <CardTitle>Документы</CardTitle>
                  <CardDescription>Документы по клиенту {client.name}.</CardDescription>
                </div>
                <Button asChild variant="secondary">
                  <Link href={`/documents/generate?clientId=${client.id}`}>
                    <Plus className="mr-2 h-4 w-4" />
                    Создать
                  </Link>
                </Button>
              </div>
            </CardHeader>
            <CardContent>
              {documents.length === 0 ? (
                <p className="py-6 text-center text-sm text-muted-foreground">Документов пока нет.</p>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Название</TableHead>
                      <TableHead>Статус</TableHead>
                      <TableHead className="hidden sm:table-cell">Сумма</TableHead>
                      <TableHead className="hidden sm:table-cell">Дата</TableHead>
                      <TableHead className="text-right">PDF</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {documents.map((document) => (
                      <TableRow key={document.id}>
                        <TableCell>
                          <Link href={`/documents/${document.id}`} className="font-medium hover:underline">
                            {document.title}
                          </Link>
                          <div className="text-xs text-muted-foreground">{document.number}</div>
                        </TableCell>
                        <TableCell>
                          <Badge variant={document.status === 'paid' ? 'default' : document.status === 'signed' ? 'secondary' : 'outline'}>
                            {DOC_STATUS_LABELS[document.status]}
                          </Badge>
                        </TableCell>
                        <TableCell className="hidden sm:table-cell">
                          {document.amount ? formatMoney(document.amount, document.currency) : '—'}
                        </TableCell>
                        <TableCell className="hidden sm:table-cell">{formatDate(document.createdAt)}</TableCell>
                        <TableCell className="text-right">
                          <Button variant="ghost" size="icon" asChild>
                            <Link href={`/documents/${document.id}?print=1`} target="_blank">
                              <Download className="h-4 w-4" />
                              <span className="sr-only">Открыть PDF</span>
                            </Link>
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="balance">
          <Card>
            <CardHeader>
              <CardTitle>Баланс</CardTitle>
              <CardDescription>Взаиморасчёты с {client.name}.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="flex flex-col items-start justify-between gap-4 rounded-lg bg-secondary p-6 sm:flex-row sm:items-end">
                <div className="flex items-center gap-2">
                  <Euro className="h-8 w-8 text-primary" />
                  <div className="text-3xl font-bold">{formatMoney(balance)}</div>
                </div>
                <form onSubmit={submitTransaction} className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row sm:items-end">
                  <div className="grid gap-1">
                    <Label htmlFor="txn-description" className="text-xs">
                      Назначение
                    </Label>
                    <Input
                      id="txn-description"
                      value={txnDescription}
                      onChange={(event) => setTxnDescription(event.target.value)}
                      placeholder="Оплата по счёту"
                      className="sm:w-56"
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
                      placeholder="10000"
                      inputMode="decimal"
                      className="sm:w-28"
                    />
                  </div>
                  <Button type="submit" disabled={pending}>
                    Добавить
                  </Button>
                </form>
              </div>
              <div>
                <h3 className="mb-2 text-lg font-medium">История операций</h3>
                {transactions.length === 0 ? (
                  <p className="py-6 text-center text-sm text-muted-foreground">Операций пока нет.</p>
                ) : (
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Дата</TableHead>
                        <TableHead>Назначение</TableHead>
                        <TableHead className="text-right">Сумма</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {transactions.map((txn) => (
                        <TableRow key={txn.id}>
                          <TableCell>{formatDate(txn.date)}</TableCell>
                          <TableCell>{txn.description}</TableCell>
                          <TableCell className={`text-right font-medium ${txn.amount > 0 ? 'text-green-500' : 'text-red-500'}`}>
                            {formatMoney(txn.amount, txn.currency)}
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                )}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="chat">
          <Card>
            <CardHeader>
              <CardTitle>Чат</CardTitle>
              <CardDescription>Переписка по клиенту {client.name}.</CardDescription>
            </CardHeader>
            <CardContent className="flex h-[60vh] flex-col">
              <div className="flex-grow space-y-4 overflow-y-auto pr-2">
                {messages.map((interaction) => (
                  <div
                    key={interaction.id}
                    className={`flex items-start gap-3 ${interaction.author === 'employee' ? 'justify-end' : ''}`}
                  >
                    {interaction.author === 'client' && (
                      <Avatar className="h-9 w-9 border">
                        <AvatarImage src="https://placehold.co/100x100.png" alt={client.name} />
                        <AvatarFallback>{client.name.replace(/[«»]/g, '').charAt(0)}</AvatarFallback>
                      </Avatar>
                    )}
                    <div
                      className={`max-w-[75%] rounded-lg px-4 py-2 ${
                        interaction.author === 'employee' ? 'bg-primary text-primary-foreground' : 'bg-muted'
                      }`}
                    >
                      <p className="whitespace-pre-wrap text-sm">{interaction.summary}</p>
                      <p className="mt-1 text-right text-xs opacity-70">{formatDateTime(interaction.createdAt)}</p>
                    </div>
                    {interaction.author === 'employee' && (
                      <Avatar className="h-9 w-9 border">
                        <AvatarImage src="https://placehold.co/100x100.png" alt="Сотрудник" />
                        <AvatarFallback>{initials(employeeName(interaction.employeeId))}</AvatarFallback>
                      </Avatar>
                    )}
                  </div>
                ))}
                {messages.length === 0 && (
                  <p className="py-6 text-center text-sm text-muted-foreground">Сообщений пока нет.</p>
                )}
              </div>
              <form onSubmit={sendMessage} className="mt-4 flex items-center gap-2 border-t pt-4">
                <Input
                  value={message}
                  onChange={(event) => setMessage(event.target.value)}
                  placeholder="Написать сообщение…"
                  className="flex-grow"
                />
                <Button type="submit" disabled={pending || !message.trim()}>
                  <Send className="h-4 w-4" />
                  <span className="sr-only">Отправить</span>
                </Button>
              </form>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="history">
          <Card>
            <CardHeader>
              <CardTitle>История взаимодействий</CardTitle>
              <CardDescription>Звонки, встречи, письма и заметки.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <form onSubmit={submitNote} className="flex flex-col gap-2 sm:flex-row sm:items-end">
                <div className="grid gap-1 sm:w-40">
                  <Label htmlFor="note-kind" className="text-xs">
                    Тип
                  </Label>
                  <Select value={noteKind} onValueChange={(value) => setNoteKind(value as InteractionKind)}>
                    <SelectTrigger id="note-kind">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {(Object.keys(KIND_LABELS) as InteractionKind[])
                        .filter((kind) => kind !== 'message')
                        .map((kind) => (
                          <SelectItem key={kind} value={kind}>
                            {KIND_LABELS[kind]}
                          </SelectItem>
                        ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="grid flex-1 gap-1">
                  <Label htmlFor="note-text" className="text-xs">
                    Описание
                  </Label>
                  <Input
                    id="note-text"
                    value={note}
                    onChange={(event) => setNote(event.target.value)}
                    placeholder="Что обсудили, о чём договорились"
                  />
                </div>
                <Button type="submit" disabled={pending || !note.trim()}>
                  Добавить
                </Button>
              </form>

              <div className="space-y-3">
                {[...interactions]
                  .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
                  .map((interaction) => (
                    <div key={interaction.id} className="flex flex-col gap-1 rounded-lg border p-3">
                      <div className="flex flex-wrap items-center gap-2">
                        <Badge variant="outline">{KIND_LABELS[interaction.kind]}</Badge>
                        <span className="text-xs text-muted-foreground">{formatDateTime(interaction.createdAt)}</span>
                        <span className="text-xs text-muted-foreground">
                          {interaction.author === 'client' ? client.contact : employeeName(interaction.employeeId)}
                        </span>
                      </div>
                      <p className="text-sm">{interaction.summary}</p>
                    </div>
                  ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
