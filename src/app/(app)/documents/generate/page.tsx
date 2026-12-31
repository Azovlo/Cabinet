import Link from 'next/link';
import { Home } from 'lucide-react';
import { DocumentGenerator } from '@/components/document-generator';
import { requireUser } from '@/lib/auth';
import { nextDocumentNumber, readDb } from '@/lib/db';
import { TEMPLATES } from '@/lib/templates';

export default async function GenerateDocumentPage({
  searchParams,
}: {
  searchParams: Promise<{ clientId?: string }>;
}) {
  await requireUser();
  const { clientId } = await searchParams;
  const db = await readDb();
  const previewNumbers = Object.fromEntries(
    TEMPLATES.map((template) => [template.id, nextDocumentNumber(db, template.prefix)])
  );

  return (
    <div className="flex w-full flex-col gap-6">
      <div className="flex flex-wrap items-center gap-4">
        <h1 className="font-headline text-2xl font-semibold">Генератор документов</h1>
        <div className="ml-auto flex items-center gap-2 text-sm text-muted-foreground">
          <Home className="h-4 w-4" />
          <Link href="/dashboard" className="hover:text-primary">
            Главная
          </Link>
          <span>/</span>
          <span>Генератор документов</span>
        </div>
      </div>
      <DocumentGenerator
        clients={db.clients}
        company={db.company}
        initialClientId={clientId}
        previewNumbers={previewNumbers}
      />
    </div>
  );
}
