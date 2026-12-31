'use client';

import { useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { Check, X, UserX } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useToast } from '@/hooks/use-toast';
import { setAppointmentStatusAction } from '@/lib/actions/appointments';
import type { AppointmentStatus } from '@/lib/types';

interface Props {
  appointmentId: string;
  status: AppointmentStatus;
  compact?: boolean;
  iconOnly?: boolean;
}

export function AppointmentActions({ appointmentId, status, compact = false, iconOnly = false }: Props) {
  const router = useRouter();
  const { toast } = useToast();
  const [pending, startTransition] = useTransition();

  if (status !== 'planned') return null;

  const run = (next: AppointmentStatus, message: string) =>
    startTransition(async () => {
      const result = await setAppointmentStatusAction(appointmentId, next);
      if (!result.ok) {
        toast({ title: 'Не получилось', description: result.error, variant: 'destructive' });
        return;
      }
      toast({ title: message });
      router.refresh();
    });

  if (iconOnly) {
    return (
      <div className="flex items-center justify-end gap-1">
        <Button
          size="icon"
          variant="ghost"
          disabled={pending}
          onClick={() => run('done', 'Встреча отмечена как проведённая')}
          title="Проведена"
          className="h-7 w-7 rounded-lg bg-emerald-500/10 text-emerald-300 hover:bg-emerald-500/20"
        >
          <Check className="h-3.5 w-3.5" />
        </Button>
        <Button
          size="icon"
          variant="ghost"
          disabled={pending}
          onClick={() => run('no_show', 'Отмечено: клиент не пришёл')}
          title="Не пришёл"
          className="h-7 w-7 rounded-lg text-muted-foreground hover:text-amber-300"
        >
          <UserX className="h-3.5 w-3.5" />
        </Button>
        <Button
          size="icon"
          variant="ghost"
          disabled={pending}
          onClick={() => run('cancelled', 'Встреча отменена')}
          title="Отменить"
          className="h-7 w-7 rounded-lg text-muted-foreground hover:text-rose-300"
        >
          <X className="h-3.5 w-3.5" />
        </Button>
      </div>
    );
  }

  return (
    <div className="flex flex-wrap items-center gap-1.5">
      <Button
        size={compact ? 'sm' : 'default'}
        variant="secondary"
        disabled={pending}
        onClick={() => run('done', 'Встреча отмечена как проведённая')}
        className="h-8 gap-1.5 rounded-lg bg-emerald-500/15 text-emerald-300 hover:bg-emerald-500/25"
      >
        <Check className="h-3.5 w-3.5" /> Проведена
      </Button>
      <Button
        size="sm"
        variant="ghost"
        disabled={pending}
        onClick={() => run('no_show', 'Отмечено: клиент не пришёл')}
        className="h-8 gap-1.5 rounded-lg text-muted-foreground hover:text-amber-300"
      >
        <UserX className="h-3.5 w-3.5" /> Не пришёл
      </Button>
      <Button
        size="sm"
        variant="ghost"
        disabled={pending}
        onClick={() => run('cancelled', 'Встреча отменена')}
        className="h-8 gap-1.5 rounded-lg text-muted-foreground hover:text-rose-300"
      >
        <X className="h-3.5 w-3.5" /> Отменить
      </Button>
    </div>
  );
}
