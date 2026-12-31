import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import { ClientImport } from '@/components/client-import';
import { requireUser } from '@/lib/auth';
import { readDb } from '@/lib/db';
import { normalizePhone } from '@/lib/whatsapp';

export default async function ImportClientsPage() {
  await requireUser();
  const db = await readDb();
  const existingPhones = db.clients.map((client) => normalizePhone(client.phone)).filter(Boolean);

  return (
    <div className="space-y-6">
      <header className="fade-up">
        <Link href="/clients" className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground">
          <ArrowLeft className="h-3.5 w-3.5" /> К клиентам
        </Link>
        <h1 className="mt-2 font-headline text-3xl font-semibold tracking-tight">Импорт базы номеров</h1>
        <p className="mt-2 max-w-2xl text-sm text-muted-foreground">
          Загрузите CSV или вставьте строки из таблицы — панель нормализует номера, отбросит дубли и создаст
          карточки клиентов, готовые к рассылке в WhatsApp.
        </p>
      </header>

      <ClientImport existingPhones={existingPhones} />
    </div>
  );
}
