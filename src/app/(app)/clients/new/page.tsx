import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { ClientForm } from '@/components/client-form';
import { requireUser } from '@/lib/auth';

export default async function NewClientPage() {
  await requireUser();

  return (
    <div className="space-y-6">
      <header className="fade-up flex items-center gap-3">
        <Button variant="ghost" size="icon" asChild className="rounded-xl">
          <Link href="/clients">
            <ArrowLeft className="h-4 w-4" />
          </Link>
        </Button>
        <div>
          <p className="text-sm text-muted-foreground">картотека</p>
          <h1 className="font-headline text-2xl font-semibold tracking-tight">Новый клиент</h1>
        </div>
      </header>
      <div className="fade-up" style={{ animationDelay: '60ms' }}>
        <ClientForm />
      </div>
    </div>
  );
}
