import { Activity, Clock, FileEdit, FileUp, UserMinus, UserPlus } from 'lucide-react';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { TeamChart } from '@/components/team-chart';
import { requireUser } from '@/lib/auth';
import { readDb } from '@/lib/db';
import { formatDateTime, formatMoney } from '@/lib/format';


export default async function AnalyticsPage() {
  await requireUser();
  const db = await readDb();

  const paidDocumentIds = new Set(db.transactions.map((txn) => txn.documentId).filter(Boolean));
  const stats = db.employees.map((employee) => {
    const clients = db.clients.filter((client) => client.ownerId === employee.id);
    const documents = db.documents.filter((document) => document.createdById === employee.id);
    const revenue = db.transactions
      .filter((txn) => txn.documentId && documents.some((document) => document.id === txn.documentId))
      .reduce((sum, txn) => sum + txn.amount, 0);
    const lastInteraction = db.interactions
      .filter((interaction) => interaction.employeeId === employee.id)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))[0];

    return {
      employee,
      clients: clients.length,
      activeClients: clients.filter((client) => client.status === 'active').length,
      documents: documents.length,
      signed: documents.filter((document) => document.status === 'signed' || document.status === 'paid').length,
      revenue,
      lastActivity: lastInteraction?.createdAt,
    };
  });

  const chartData = stats.map((item) => ({
    name: item.employee.name.split(' ')[0],
    clients: item.clients,
    documents: item.documents,
  }));

  const totalRevenue = db.transactions.filter((txn) => txn.amount > 0).reduce((sum, txn) => sum + txn.amount, 0);
  const paidDocs = db.documents.filter((document) => document.status === 'paid').length;
  const conversion = db.documents.length ? Math.round((paidDocs / db.documents.length) * 100) : 0;
  const avgDeal = paidDocs ? Math.round(totalRevenue / paidDocs) : 0;

  return (
    <div className="flex flex-col gap-8">
      <div>
        <h1 className="font-headline text-3xl font-bold">Аналитика</h1>
        <p className="text-muted-foreground">Данные считаются по текущему состоянию базы, без демо-заглушек.</p>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">Поступления</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{formatMoney(totalRevenue)}</div>
            <p className="text-xs text-muted-foreground">Все платежи по клиентам</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">Конверсия в оплату</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{conversion}%</div>
            <p className="text-xs text-muted-foreground">
              Оплачено {paidDocs} из {db.documents.length} документов
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">Средний чек</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{formatMoney(avgDeal)}</div>
            <p className="text-xs text-muted-foreground">По оплаченным документам</p>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Показатели по сотрудникам</CardTitle>
          <CardDescription>Клиенты в работе и созданные документы.</CardDescription>
        </CardHeader>
        <CardContent className="pl-2">
          <TeamChart data={chartData} />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Статистика по сотрудникам</CardTitle>
          <CardDescription>Клиенты, документы и поступления по каждому менеджеру.</CardDescription>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Сотрудник</TableHead>
                <TableHead>Действия</TableHead>
                <TableHead>Последняя активность</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {stats.map((item) => (
                <TableRow key={item.employee.id}>
                  <TableCell>
                    <div className="flex items-center gap-3">
                      <Avatar className="h-10 w-10 border">
                        <AvatarImage src="https://placehold.co/100x100.png" alt={item.employee.name} />
                        <AvatarFallback>{item.employee.name.charAt(0)}</AvatarFallback>
                      </Avatar>
                      <div>
                        <div className="font-medium">{item.employee.name}</div>
                        <div className="text-sm text-muted-foreground">{item.employee.email}</div>
                      </div>
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className="grid grid-cols-1 gap-x-4 gap-y-2 text-sm sm:grid-cols-2">
                      <div className="flex items-center gap-1.5">
                        <UserPlus className="h-4 w-4 text-green-500" /> Клиентов: <span className="font-semibold">{item.clients}</span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <UserMinus className="h-4 w-4 text-red-500" /> Из них активных:{' '}
                        <span className="font-semibold">{item.activeClients}</span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <FileUp className="h-4 w-4 text-blue-500" /> Документов: <span className="font-semibold">{item.documents}</span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <FileEdit className="h-4 w-4 text-yellow-500" /> Подписано/оплачено:{' '}
                        <span className="font-semibold">{item.signed}</span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <Activity className="h-4 w-4 text-purple-500" /> Поступления:{' '}
                        <span className="font-semibold">{formatMoney(item.revenue)}</span>
                      </div>
                      <div className="flex items-center gap-1.5 text-muted-foreground">
                        Оплачено документов:{' '}
                        <span className="font-semibold">
                          {db.documents.filter((document) => document.createdById === item.employee.id && paidDocumentIds.has(document.id)).length}
                        </span>
                      </div>
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className="flex flex-col gap-1 text-sm">
                      <Badge variant="outline" className="w-fit">
                        {item.employee.role === 'admin' ? 'Администратор' : 'Менеджер'}
                      </Badge>
                      <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
                        <Clock className="h-3 w-3" />
                        {item.lastActivity ? formatDateTime(item.lastActivity) : 'активности нет'}
                      </span>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
