import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowLeft } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { ClientForm } from '@/components/client-form';
import { requireUser } from '@/lib/auth';
import { readDb } from '@/lib/db';

export default async function EditClientPage({ params }: { params: Promise<{ id: string }> }) {
  await requireUser();
  const { id } = await params;
  const db = await readDb();
  const client = db.clients.find((item) => item.id === id);
  if (!client) notFound();

  return (
    <div className="space-y-6">
      <header className="fade-up flex items-center gap-3">
        <Button variant="ghost" size="icon" asChild className="rounded-xl">
          <Link href={`/clients/${client.id}`}>
            <ArrowLeft className="h-4 w-4" />
          </Link>
        </Button>
        <div>
          <p className="text-sm text-muted-foreground">картотека</p>
          <h1 className="font-headline text-2xl font-semibold tracking-tight">{client.name}</h1>
        </div>
      </header>
      <div className="fade-up" style={{ animationDelay: '60ms' }}>
        <ClientForm initial={client} />
      </div>
    </div>
  );
}
