import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowLeft } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { BroadcastRunner } from '@/components/broadcast-runner';
import { requireUser } from '@/lib/auth';
import { readDb } from '@/lib/db';
import { formatDate } from '@/lib/format';
import { getWhatsAppConfig } from '@/lib/whatsapp-server';
import { audienceSummary, statsOf } from '@/lib/whatsapp';
import type { BroadcastStatus } from '@/lib/types';

const STATUS_LABELS: Record<BroadcastStatus, string> = {
  draft: 'Черновик',
  sending: 'Отправляется',
  done: 'Завершена',
  cancelled: 'Отменена',
};

export default async function BroadcastPage({ params }: { params: Promise<{ id: string }> }) {
  await requireUser();
  const { id } = await params;
  const db = await readDb();
  const broadcast = db.broadcasts.find((item) => item.id === id);
  if (!broadcast) notFound();

  const recipients = db.broadcastRecipients
    .filter((item) => item.broadcastId === id)
    .sort((a, b) => a.name.localeCompare(b.name, 'ru'));
  const stats = statsOf(recipients);
  const config = getWhatsAppConfig();

  return (
    <div className="space-y-6">
      <header className="fade-up">
        <Link href="/broadcasts" className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground">
          <ArrowLeft className="h-3.5 w-3.5" /> К рассылкам
        </Link>
        <div className="mt-2 flex flex-wrap items-center gap-3">
          <h1 className="font-headline text-3xl font-semibold tracking-tight">{broadcast.title}</h1>
          <Badge variant="outline" className="border-white/10 bg-white/5 text-xs">
            {STATUS_LABELS[broadcast.status]}
          </Badge>
        </div>
        <p className="mt-2 max-w-3xl whitespace-pre-line text-sm text-muted-foreground">{broadcast.body}</p>
        <p className="mt-2 text-xs text-muted-foreground">
          {audienceSummary(broadcast.audience)} · создана {formatDate(broadcast.createdAt)} · получателей {stats.total}
        </p>
      </header>

      <BroadcastRunner
        broadcast={broadcast}
        recipients={recipients}
        automatic={config.automatic}
        ready={config.ready}
        providerLabel={config.label}
      />
    </div>
  );
}
