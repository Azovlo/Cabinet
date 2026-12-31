import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { ClientForm } from '@/components/client-form';

export default function NewClientPage() {
  return (
    <div className="flex w-full flex-col gap-4">
      <div className="flex items-center gap-4">
        <Button variant="outline" size="icon" asChild>
          <Link href="/clients">
            <ArrowLeft className="h-4 w-4" />
            <span className="sr-only">Назад</span>
          </Link>
        </Button>
        <h1 className="font-headline text-xl font-semibold tracking-tight">Новый клиент</h1>
      </div>
      <ClientForm />
    </div>
  );
}
