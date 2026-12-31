import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Download } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { DeleteDocumentButton } from '@/components/delete-document-button';
import { DocumentStatusSelect } from '@/components/document-status-select';
import { AutoPrint, PrintButton } from '@/components/print-tools';
import { requireUser } from '@/lib/auth';
import { readDb } from '@/lib/db';
import { DOC_STATUS_LABELS, formatDate, formatMoney } from '@/lib/format';

export default async function DocumentPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ print?: string }>;
}) {
  const user = await requireUser();
  const { id } = await params;
  const { print } = await searchParams;
  const db = await readDb();

  const document = db.documents.find((item) => item.id === id);
  if (!document) notFound();

  const client = db.clients.find((item) => item.id === document.clientId);
  const author = db.employees.find((employee) => employee.id === document.createdById);

  return (
    <div className="flex w-full flex-col gap-4">
      <AutoPrint enabled={print === '1'} />

      <div className="no-print flex flex-wrap items-center gap-3">
        <Button variant="outline" asChild>
          <Link href="/documents">← К документам</Link>
        </Button>
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant="outline">{document.number}</Badge>
          <DocumentStatusSelect documentId={document.id} status={document.status} />
          {document.amount > 0 && <Badge variant="secondary">{formatMoney(document.amount, document.currency)}</Badge>}
        </div>
        <div className="ml-auto flex items-center gap-2">
          <PrintButton />
          <Button variant="ghost" size="icon" asChild>
            <Link href={`/documents/${document.id}?print=1`} target="_blank">
              <Download className="h-4 w-4" />
              <span className="sr-only">Открыть PDF</span>
            </Link>
          </Button>
          {user.role === 'admin' && (
            <DeleteDocumentButton documentId={document.id} afterDeleteHref="/documents" />
          )}
        </div>
      </div>

      <Card className="no-print">
        <CardContent className="flex flex-wrap items-center gap-x-6 gap-y-1 pt-6 text-sm text-muted-foreground">
          <span>
            Клиент:{' '}
            {client ? (
              <Link href={`/clients/${client.id}`} className="font-medium text-foreground hover:underline">
                {client.name}
              </Link>
            ) : (
              '—'
            )}
          </span>
          <span>Статус: {DOC_STATUS_LABELS[document.status]}</span>
          <span>Создан: {formatDate(document.createdAt)}</span>
          <span>Срок: {formatDate(document.dueDate)}</span>
          <span>Автор: {author?.name ?? '—'}</span>
        </CardContent>
      </Card>

      <div className="print-sheet mx-auto w-full max-w-[820px] rounded-lg bg-white p-8 text-black shadow-xl sm:p-12">
        <h1 className="mb-1 font-headline text-xl font-bold">{document.title}</h1>
        <p className="mb-6 text-xs text-neutral-500">Документ № {document.number}</p>
        <pre className="whitespace-pre-wrap font-sans text-[13px] leading-relaxed">{document.content}</pre>
      </div>

      <p className="no-print text-center text-xs text-muted-foreground">
        PDF: нажмите «Печать / PDF» и выберите «Сохранить как PDF». Электронная подпись оформляется в вашем сервисе ЭДО.
      </p>
    </div>
  );
}
