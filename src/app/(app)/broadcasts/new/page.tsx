import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import { BroadcastComposer } from '@/components/broadcast-composer';
import { requireUser } from '@/lib/auth';
import { readDb } from '@/lib/db';
import { getWhatsAppConfig } from '@/lib/whatsapp-server';

export default async function NewBroadcastPage() {
  await requireUser();
  const db = await readDb();
  const config = getWhatsAppConfig();

  const tags = Array.from(new Set(db.clients.flatMap((client) => client.tags)))
    .filter(Boolean)
    .sort((a, b) => a.localeCompare(b, 'ru'));

  return (
    <div className="space-y-6">
      <header className="fade-up">
        <Link href="/broadcasts" className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground">
          <ArrowLeft className="h-3.5 w-3.5" /> К рассылкам
        </Link>
        <h1 className="mt-2 font-headline text-3xl font-semibold tracking-tight">Новая рассылка</h1>
        <p className="mt-2 max-w-2xl text-sm text-muted-foreground">
          Три шага: выбрать аудиторию, написать текст с подстановкой имени и отправить. Отписавшиеся и номера
          без WhatsApp отсеиваются автоматически.
        </p>
      </header>

      <BroadcastComposer clients={db.clients} tags={tags} settings={db.whatsapp} config={config} />
    </div>
  );
}
