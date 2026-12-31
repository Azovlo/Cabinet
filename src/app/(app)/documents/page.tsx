import Link from 'next/link';
import { Download, FilePlus2 } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { DeleteDocumentButton } from '@/components/delete-document-button';
import { DocumentStatusSelect } from '@/components/document-status-select';
import { ListFilters } from '@/components/list-filters';
import { requireUser } from '@/lib/auth';
import { readDb } from '@/lib/db';
import { DOC_STATUS_LABELS, DOC_STATUS_ORDER, formatDate, formatMoney } from '@/lib/format';
import type { DocStatus } from '@/lib/types';

export default async function DocumentsPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; status?: string }>;
}) {
  const user = await requireUser();
  const { q = '', status = 'all' } = await searchParams;
  const db = await readDb();
  const clientsById = new Map(db.clients.map((client) => [client.id, client]));

  const query = q.trim().toLowerCase();
  const documents = db.documents
    .filter((document) => {
      const matchesStatus = status === 'all' || document.status === status;
      if (!matchesStatus) return false;
      if (!query) return true;
      const client = clientsById.get(document.clientId);
      return [document.title, document.number, client?.name ?? ''].join(' ').toLowerCase().includes(query);
    })
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));

  const total = documents.reduce((sum, document) => sum + document.amount, 0);

  return (
    <Card>
      <CardHeader>
        <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <CardTitle className="font-headline">Документы</CardTitle>
            <CardDescription>
              {documents.length} документов на сумму {formatMoney(total)}
            </CardDescription>
          </div>
          <Button asChild>
            <Link href="/documents/generate">
              <FilePlus2 />
              Создать документ
            </Link>
          </Button>
        </div>
        <ListFilters
          basePath="/documents"
          placeholder="Поиск по названию, номеру, клиенту…"
          initialQuery={q}
          initialStatus={status}
          allLabel="Все статусы"
          options={DOC_STATUS_ORDER.map((value) => ({ value, label: DOC_STATUS_LABELS[value] }))}
        />
      </CardHeader>
      <CardContent>
        {documents.length === 0 ? (
          <p className="py-10 text-center text-sm text-muted-foreground">Документов не найдено.</p>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Документ</TableHead>
                <TableHead className="hidden sm:table-cell">Клиент</TableHead>
                <TableHead>Статус</TableHead>
                <TableHead className="hidden md:table-cell text-right">Сумма</TableHead>
                <TableHead className="hidden lg:table-cell">Дата</TableHead>
                <TableHead className="text-right">Действия</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {documents.map((document) => {
                const client = clientsById.get(document.clientId);
                return (
                  <TableRow key={document.id}>
                    <TableCell>
                      <Link href={`/documents/${document.id}`} className="font-medium hover:underline">
                        {document.title}
                      </Link>
                      <div className="text-xs text-muted-foreground">{document.number}</div>
                    </TableCell>
                    <TableCell className="hidden sm:table-cell">
                      {client ? (
                        <Link href={`/clients/${client.id}`} className="hover:underline">
                          {client.name}
                        </Link>
                      ) : (
                        '—'
                      )}
                    </TableCell>
                    <TableCell>
                      <DocumentStatusSelect documentId={document.id} status={document.status} />
                    </TableCell>
                    <TableCell className="hidden md:table-cell text-right">
                      {document.amount ? formatMoney(document.amount, document.currency) : '—'}
                    </TableCell>
                    <TableCell className="hidden lg:table-cell">{formatDate(document.createdAt)}</TableCell>
                    <TableCell className="text-right">
                      <div className="flex items-center justify-end gap-1">
                        <Button variant="ghost" size="icon" asChild>
                          <Link href={`/documents/${document.id}?print=1`} target="_blank">
                            <Download className="h-4 w-4" />
                            <span className="sr-only">PDF</span>
                          </Link>
                        </Button>
                        {user.role === 'admin' && (
                          <DeleteDocumentButton documentId={document.id} afterDeleteHref="/documents" />
                        )}
                      </div>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        )}
      </CardContent>
    </Card>
  );
}
