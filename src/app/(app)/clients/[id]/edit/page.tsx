import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowLeft } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { ClientForm } from '@/components/client-form';
import { DeleteClientButton } from '@/components/delete-client-button';
import { requireUser } from '@/lib/auth';
import { readDb } from '@/lib/db';

export default async function EditClientPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireUser();
  const { id } = await params;
  const db = await readDb();
  const client = db.clients.find((item) => item.id === id);
  if (!client) notFound();

  return (
    <div className="flex w-full flex-col gap-4">
      <div className="flex items-center gap-4">
        <Button variant="outline" size="icon" asChild>
          <Link href={`/clients/${client.id}`}>
            <ArrowLeft className="h-4 w-4" />
            <span className="sr-only">Назад</span>
          </Link>
        </Button>
        <h1 className="font-headline text-xl font-semibold tracking-tight">Редактирование: {client.name}</h1>
      </div>
      <ClientForm initial={client} />
      {user.role === 'admin' && <DeleteClientButton clientId={client.id} clientName={client.name} />}
    </div>
  );
}
