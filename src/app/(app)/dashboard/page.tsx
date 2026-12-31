import Link from 'next/link';
import { Briefcase, FileCheck2, FilePlus2, PlusCircle, TrendingUp, Users } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { DocumentsChart } from '@/components/documents-chart';
import { requireUser } from '@/lib/auth';
import { readDb } from '@/lib/db';
import { CLIENT_STATUS_LABELS, DOC_STATUS_LABELS, formatDate, formatMoney, monthKey } from '@/lib/format';


function lastMonths(count: number) {
  const months: { key: string; label: string }[] = [];
  const formatter = new Intl.DateTimeFormat('ru-RU', { month: 'short' });
  const cursor = new Date();
  cursor.setDate(1);
  for (let index = count - 1; index >= 0; index -= 1) {
    const date = new Date(cursor);
    date.setMonth(cursor.getMonth() - index);
    months.push({
      key: `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`,
      label: formatter.format(date).replace('.', ''),
    });
  }
  return months;
}

export default async function DashboardPage() {
  const user = await requireUser();
  const db = await readDb();

  const clientsById = new Map(db.clients.map((client) => [client.id, client]));
  const monthStart = new Date();
  monthStart.setDate(1);
  monthStart.setHours(0, 0, 0, 0);

  const newClientsThisMonth = db.clients.filter((client) => new Date(client.createdAt) >= monthStart).length;
  const activeClients = db.clients.filter((client) => client.status === 'active').length;
  const docsInProgress = db.documents.filter((doc) => doc.status === 'draft' || doc.status === 'sent').length;
  const revenue = db.transactions
    .filter((txn) => txn.amount > 0)
    .reduce((sum, txn) => sum + txn.amount, 0);

  const months = lastMonths(6);
  const chartData = months.map((month) => ({
    month: month.label,
    created: db.documents.filter((doc) => monthKey(doc.createdAt) === month.key).length,
    paid: db.documents.filter((doc) => doc.status === 'paid' && monthKey(doc.updatedAt) === month.key).length,
  }));

  const recentClients = [...db.clients]
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .slice(0, 5);

  const recentDocuments = [...db.documents]
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .slice(0, 5);

  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="font-headline text-3xl font-bold">Главная</h1>
          <p className="text-muted-foreground">
            {user.name}, привет. Сводка по клиентам и документам на {formatDate(new Date().toISOString())}.
          </p>
        </div>
        <div className="flex w-full gap-2 sm:w-auto">
          <Button asChild className="flex-1 sm:flex-none">
            <Link href="/clients/new">
              <PlusCircle />
              Добавить клиента
            </Link>
          </Button>
          <Button variant="secondary" asChild className="flex-1 sm:flex-none">
            <Link href="/documents/generate">
              <FilePlus2 />
              Создать документ
            </Link>
          </Button>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Клиентов в базе</CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{db.clients.length}</div>
            <p className="text-xs text-muted-foreground">+{newClientsThisMonth} с начала месяца</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Активные клиенты</CardTitle>
            <TrendingUp className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{activeClients}</div>
            <p className="text-xs text-muted-foreground">Со статусом «Активный»</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Документов в работе</CardTitle>
            <Briefcase className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{docsInProgress}</div>
            <p className="text-xs text-muted-foreground">Черновики и отправленные</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Поступления</CardTitle>
            <FileCheck2 className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{formatMoney(revenue)}</div>
            <p className="text-xs text-muted-foreground">Сумма всех платежей</p>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-7">
        <Card className="lg:col-span-4">
          <CardHeader>
            <CardTitle className="font-headline">Документы по месяцам</CardTitle>
            <CardDescription>Созданные документы и оплаченные за последние 6 месяцев.</CardDescription>
          </CardHeader>
          <CardContent className="pl-2">
            <DocumentsChart data={chartData} />
          </CardContent>
        </Card>

        <Card className="lg:col-span-3">
          <CardHeader>
            <CardTitle className="font-headline">Последние клиенты</CardTitle>
            <CardDescription>Недавно добавленные в базу.</CardDescription>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Клиент</TableHead>
                  <TableHead className="text-right">Статус</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {recentClients.map((client) => (
                  <TableRow key={client.id}>
                    <TableCell>
                      <Link href={`/clients/${client.id}`} className="font-medium hover:underline">
                        {client.name}
                      </Link>
                      <div className="hidden text-sm text-muted-foreground md:block">{client.contact}</div>
                    </TableCell>
                    <TableCell className="text-right">
                      <Badge variant={client.status === 'active' ? 'default' : client.status === 'lead' ? 'secondary' : 'outline'}>
                        {CLIENT_STATUS_LABELS[client.status]}
                      </Badge>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="font-headline">Последние документы</CardTitle>
          <CardDescription>Свежие документы по всем клиентам.</CardDescription>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Документ</TableHead>
                <TableHead className="hidden sm:table-cell">Клиент</TableHead>
                <TableHead>Статус</TableHead>
                <TableHead className="hidden md:table-cell text-right">Сумма</TableHead>
                <TableHead className="hidden md:table-cell">Дата</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {recentDocuments.map((document) => (
                <TableRow key={document.id}>
                  <TableCell>
                    <Link href={`/documents/${document.id}`} className="font-medium hover:underline">
                      {document.title}
                    </Link>
                    <div className="text-xs text-muted-foreground">{document.number}</div>
                  </TableCell>
                  <TableCell className="hidden sm:table-cell">
                    {clientsById.get(document.clientId)?.name ?? '—'}
                  </TableCell>
                  <TableCell>
                    <Badge variant={document.status === 'paid' ? 'default' : document.status === 'signed' ? 'secondary' : 'outline'}>
                      {DOC_STATUS_LABELS[document.status]}
                    </Badge>
                  </TableCell>
                  <TableCell className="hidden md:table-cell text-right">
                    {document.amount ? formatMoney(document.amount, document.currency) : '—'}
                  </TableCell>
                  <TableCell className="hidden md:table-cell">{formatDate(document.createdAt)}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
