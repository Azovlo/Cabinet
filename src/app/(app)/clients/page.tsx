import Link from 'next/link';
import { PlusCircle } from 'lucide-react';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { ListFilters } from '@/components/list-filters';
import { requireUser } from '@/lib/auth';
import { readDb } from '@/lib/db';
import { CLIENT_STATUS_LABELS, formatDate } from '@/lib/format';
import type { ClientStatus } from '@/lib/types';

export default async function ClientsPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; status?: string }>;
}) {
  await requireUser();
  const { q = '', status = 'all' } = await searchParams;
  const db = await readDb();

  const query = q.trim().toLowerCase();
  const clients = db.clients.filter((client) => {
    const matchesStatus = status === 'all' || client.status === status;
    const matchesQuery =
      !query ||
      [client.name, client.contact, client.email, client.phone, client.inn]
        .join(' ')
        .toLowerCase()
        .includes(query);
    return matchesStatus && matchesQuery;
  });

  return (
    <Card>
      <CardHeader>
        <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <CardTitle className="font-headline">Клиенты</CardTitle>
            <CardDescription>Найдено: {clients.length} из {db.clients.length}</CardDescription>
          </div>
          <Button asChild>
            <Link href="/clients/new">
              <PlusCircle />
              Добавить клиента
            </Link>
          </Button>
        </div>
        <ListFilters
          basePath="/clients"
          placeholder="Поиск по названию, контакту, ИНН…"
          initialQuery={q}
          initialStatus={status}
          allLabel="Все статусы"
          options={(Object.keys(CLIENT_STATUS_LABELS) as ClientStatus[]).map((value) => ({
            value,
            label: CLIENT_STATUS_LABELS[value],
          }))}
        />
      </CardHeader>
      <CardContent>
        {clients.length === 0 ? (
          <p className="py-10 text-center text-sm text-muted-foreground">
            Ничего не найдено. Измените запрос или добавьте клиента.
          </p>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Клиент</TableHead>
                <TableHead className="hidden sm:table-cell">Контакт</TableHead>
                <TableHead>Статус</TableHead>
                <TableHead className="hidden md:table-cell">ИНН</TableHead>
                <TableHead className="hidden lg:table-cell">Добавлен</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {clients.map((client) => (
                <TableRow key={client.id} className="group">
                  <TableCell>
                    <Link href={`/clients/${client.id}`} className="flex items-center gap-3">
                      <Avatar className="h-9 w-9 border">
                        <AvatarImage src="https://placehold.co/100x100.png" alt={client.name} />
                        <AvatarFallback>{client.name.replace(/[«»]/g, '').charAt(0)}</AvatarFallback>
                      </Avatar>
                      <span>
                        <span className="block font-medium group-hover:underline">{client.name}</span>
                        <span className="block text-xs text-muted-foreground">{client.email}</span>
                      </span>
                    </Link>
                  </TableCell>
                  <TableCell className="hidden sm:table-cell">
                    <span className="block">{client.contact}</span>
                    <span className="block text-xs text-muted-foreground">{client.phone}</span>
                  </TableCell>
                  <TableCell>
                    <Badge variant={client.status === 'active' ? 'default' : client.status === 'lead' ? 'secondary' : 'outline'}>
                      {CLIENT_STATUS_LABELS[client.status]}
                    </Badge>
                  </TableCell>
                  <TableCell className="hidden md:table-cell font-mono text-xs">
                    {client.inn || '—'}
                  </TableCell>
                  <TableCell className="hidden lg:table-cell">{formatDate(client.createdAt)}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </CardContent>
    </Card>
  );
}
