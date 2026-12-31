'use client';

import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { CheckCheck, ExternalLink, Play, RotateCcw, Send, Square } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { useToast } from '@/hooks/use-toast';
import {
  cancelBroadcastAction,
  markRecipientSentAction,
  retryFailedAction,
  sendBatchAction,
} from '@/lib/actions/broadcasts';
import { statsOf, waLink, type BroadcastStats } from '@/lib/whatsapp';
import type { Broadcast, BroadcastRecipient } from '@/lib/types';

interface Props {
  broadcast: Broadcast;
  recipients: BroadcastRecipient[];
  automatic: boolean;
  ready: boolean;
  providerLabel: string;
}

const STATUS_LABEL: Record<BroadcastRecipient['status'], string> = {
  pending: 'в очереди',
  sent: 'отправлено',
  failed: 'ошибка',
  skipped: 'пропущен',
};

const STATUS_CLASS: Record<BroadcastRecipient['status'], string> = {
  pending: 'text-muted-foreground',
  sent: 'text-emerald-300',
  failed: 'text-rose-300',
  skipped: 'text-muted-foreground/70',
};

const SKIP_LABEL: Record<string, string> = {
  opt_out: 'отписался',
  no_phone: 'нет номера',
  duplicate: 'дубль номера',
  cancelled: 'отменено',
};

export function BroadcastRunner({ broadcast, recipients, automatic, ready, providerLabel }: Props) {
  const router = useRouter();
  const { toast } = useToast();
  const [pending, startTransition] = useTransition();
  const [stats, setStats] = useState<BroadcastStats>(() => statsOf(recipients));
  const [running, setRunning] = useState(false);

  const sendable = stats.total - stats.skipped;

  const runBatches = async (all: boolean) => {
    if (!automatic || !ready) return;
    setRunning(true);
    try {
      let guard = 0;
      let remaining = stats.pending;
      while (remaining > 0 && guard < 200) {
        const result = await sendBatchAction(broadcast.id, all ? 10 : 5);
        if (!result.ok) {
          toast({ title: 'Остановились', description: result.error, variant: 'destructive' });
          break;
        }
        if (result.stats) {
          setStats(result.stats);
          remaining = result.stats.pending;
        } else {
          break;
        }
        if (!all) break;
        guard += 1;
      }
      toast({ title: 'Отправка завершена', description: 'Статусы обновлены' });
      router.refresh();
    } finally {
      setRunning(false);
    }
  };

  const markSent = (recipientId: string) => {
    startTransition(async () => {
      const result = await markRecipientSentAction(recipientId);
      if (!result.ok) {
        toast({ title: 'Не отмечено', description: result.error, variant: 'destructive' });
        return;
      }
      setStats((prev) => ({ ...prev, sent: prev.sent + 1, pending: Math.max(0, prev.pending - 1) }));
      router.refresh();
    });
  };

  const cancel = () => {
    startTransition(async () => {
      const result = await cancelBroadcastAction(broadcast.id);
      if (!result.ok) {
        toast({ title: 'Не получилось', description: result.error, variant: 'destructive' });
        return;
      }
      toast({ title: 'Рассылка отменена' });
      router.refresh();
    });
  };

  const retry = () => {
    startTransition(async () => {
      const result = await retryFailedAction(broadcast.id);
      if (!result.ok) {
        toast({ title: 'Нечего повторять', description: result.error, variant: 'destructive' });
        return;
      }
      toast({ title: 'Ошибки вернули в очередь' });
      router.refresh();
    });
  };

  const progress = sendable ? Math.round(((stats.sent + stats.failed) / sendable) * 100) : 0;
  const busy = pending || running;

  return (
    <div className="space-y-5">
      <section className="glass rounded-2xl p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="text-sm text-muted-foreground">
            Отправлено <span className="font-medium text-foreground">{stats.sent}</span> из {sendable}
            {stats.failed ? <span className="text-rose-300"> · ошибок {stats.failed}</span> : null}
            {stats.skipped ? <span> · пропущено {stats.skipped}</span> : null}
          </div>
          <div className="flex flex-wrap gap-2">
            {automatic && ready ? (
              <>
                <Button onClick={() => runBatches(false)} disabled={busy || stats.pending === 0}>
                  <Send className="mr-2 h-4 w-4" /> Следующие 5
                </Button>
                <Button variant="outline" className="border-white/10 bg-white/5" onClick={() => runBatches(true)} disabled={busy || stats.pending === 0}>
                  <Play className="mr-2 h-4 w-4" /> Отправить всё
                </Button>
              </>
            ) : (
              <span className="rounded-lg border border-white/10 bg-black/20 px-3 py-1.5 text-xs text-muted-foreground">
                {providerLabel}: открывайте ссылки и отмечайте отправку
              </span>
            )}
            {stats.failed > 0 ? (
              <Button variant="ghost" className="text-muted-foreground" onClick={retry} disabled={busy}>
                <RotateCcw className="mr-2 h-4 w-4" /> Повторить ошибки
              </Button>
            ) : null}
            {stats.pending > 0 ? (
              <Button variant="ghost" className="text-muted-foreground" onClick={cancel} disabled={busy}>
                <Square className="mr-2 h-4 w-4" /> Отменить
              </Button>
            ) : null}
          </div>
        </div>
        <Progress value={progress} className="mt-4 h-2 bg-white/5" />
      </section>

      <section className="glass overflow-hidden rounded-2xl">
        <Table>
          <TableHeader>
            <TableRow className="border-white/5 hover:bg-transparent">
              <TableHead>Получатель</TableHead>
              <TableHead>Номер</TableHead>
              <TableHead>Статус</TableHead>
              <TableHead className="text-right">Действие</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {recipients.map((recipient) => {
              const link = waLink(recipient.phone, recipient.text);
              return (
                <TableRow key={recipient.id} className="border-white/5">
                  <TableCell>
                    <span className="font-medium">{recipient.name}</span>
                    <p className="mt-0.5 line-clamp-1 max-w-md text-xs text-muted-foreground">{recipient.text}</p>
                  </TableCell>
                  <TableCell className="text-sm text-muted-foreground">{recipient.phone || '—'}</TableCell>
                  <TableCell className={`text-sm ${STATUS_CLASS[recipient.status]}`}>
                    {STATUS_LABEL[recipient.status]}
                    {recipient.skipReason ? (
                      <span className="text-muted-foreground"> · {SKIP_LABEL[recipient.skipReason] ?? recipient.skipReason}</span>
                    ) : null}
                    {recipient.error ? <span className="block text-xs text-rose-300/80">{recipient.error}</span> : null}
                  </TableCell>
                  <TableCell className="text-right">
                    {recipient.status === 'pending' && recipient.phone ? (
                      <div className="flex items-center justify-end gap-1">
                        <Button asChild size="sm" variant="ghost" className="text-emerald-300 hover:text-emerald-200">
                          <a href={link} target="_blank" rel="noreferrer">
                            <ExternalLink className="mr-1 h-3.5 w-3.5" /> WhatsApp
                          </a>
                        </Button>
                        <Button size="sm" variant="ghost" className="text-muted-foreground" onClick={() => markSent(recipient.id)} disabled={busy}>
                          <CheckCheck className="mr-1 h-3.5 w-3.5" /> Отправлено
                        </Button>
                      </div>
                    ) : recipient.status === 'sent' ? (
                      <span className="text-xs text-muted-foreground">
                        {recipient.sentAt ? new Date(recipient.sentAt).toLocaleString('ru-RU', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }) : ''}
                      </span>
                    ) : (
                      <a
                        href={link}
                        target="_blank"
                        rel="noreferrer"
                        className="text-xs text-muted-foreground hover:text-foreground"
                      >
                        Открыть ↗
                      </a>
                    )}
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </section>
    </div>
  );
}
