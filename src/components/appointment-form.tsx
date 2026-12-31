'use client';

import { useMemo, useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { CalendarPlus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useToast } from '@/hooks/use-toast';
import { createAppointmentAction } from '@/lib/actions/appointments';
import type { Service } from '@/lib/types';

interface Props {
  clients: { id: string; name: string }[];
  services: Service[];
  defaultClientId?: string;
  triggerLabel?: string;
  className?: string;
  variant?: 'default' | 'secondary' | 'outline' | 'ghost';
  hideTrigger?: boolean;
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
}

function localInputValue(date: Date) {
  const shifted = new Date(date.getTime() - date.getTimezoneOffset() * 60000);
  return shifted.toISOString().slice(0, 16);
}

export function AppointmentForm({
  clients,
  services,
  defaultClientId,
  triggerLabel = 'Новая запись',
  className,
  variant = 'default',
  hideTrigger,
  open,
  defaultOpen = false,
  onOpenChange,
}: Props) {
  const router = useRouter();
  const { toast } = useToast();
  const [pending, startTransition] = useTransition();
  const [innerOpen, setInnerOpen] = useState(defaultOpen);

  const defaultStart = useMemo(() => {
    const date = new Date();
    date.setMinutes(0, 0, 0);
    date.setHours(date.getHours() + 1);
    return localInputValue(date);
  }, []);

  const [form, setForm] = useState({
    clientId: defaultClientId ?? clients[0]?.id ?? '',
    serviceId: services[0]?.id ?? '',
    startsAt: defaultStart,
    price: String(services[0]?.price ?? 0),
    note: '',
  });

  const isControlled = open !== undefined;
  const dialogOpen = isControlled ? Boolean(open) : innerOpen;
  const setDialogOpen = (next: boolean) => {
    if (isControlled) onOpenChange?.(next);
    else setInnerOpen(next);
  };

  const selectService = (serviceId: string) => {
    const service = services.find((item) => item.id === serviceId);
    setForm((prev) => ({ ...prev, serviceId, price: String(service?.price ?? prev.price) }));
  };

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    startTransition(async () => {
      const result = await createAppointmentAction({
        clientId: form.clientId,
        serviceId: form.serviceId,
        startsAt: new Date(form.startsAt).toISOString(),
        price: Number(form.price),
        note: form.note,
      });
      if (!result.ok) {
        toast({ title: 'Не удалось записать', description: result.error, variant: 'destructive' });
        return;
      }
      toast({ title: 'Запись создана', description: 'Клиент появился в расписании.' });
      setDialogOpen(false);
      setForm((prev) => ({ ...prev, note: '' }));
      router.refresh();
    });
  };

  return (
    <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
      {!hideTrigger && (
        <DialogTrigger asChild>
          <Button className={className} variant={variant}>
            <CalendarPlus className="h-4 w-4" />
            {triggerLabel}
          </Button>
        </DialogTrigger>
      )}
      <DialogContent className="glass rounded-2xl sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="font-headline text-xl">Записать клиента</DialogTitle>
          <DialogDescription>Встреча сразу появится в расписании и в карточке клиента.</DialogDescription>
        </DialogHeader>
        <form onSubmit={submit} className="grid gap-4">
          <div className="grid gap-2">
            <Label>Клиент</Label>
            <Select value={form.clientId} onValueChange={(value) => setForm((prev) => ({ ...prev, clientId: value }))}>
              <SelectTrigger>
                <SelectValue placeholder="Выберите клиента" />
              </SelectTrigger>
              <SelectContent>
                {clients.map((client) => (
                  <SelectItem key={client.id} value={client.id}>
                    {client.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="grid gap-2">
            <Label>Услуга</Label>
            <Select value={form.serviceId} onValueChange={selectService}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {services.map((service) => (
                  <SelectItem key={service.id} value={service.id}>
                    {service.name} · {service.durationMin} мин
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="grid gap-2">
              <Label>Дата и время</Label>
              <Input
                type="datetime-local"
                value={form.startsAt}
                onChange={(event) => setForm((prev) => ({ ...prev, startsAt: event.target.value }))}
                required
              />
            </div>
            <div className="grid gap-2">
              <Label>Стоимость, ₽</Label>
              <Input
                inputMode="numeric"
                value={form.price}
                onChange={(event) => setForm((prev) => ({ ...prev, price: event.target.value }))}
              />
            </div>
          </div>

          <div className="grid gap-2">
            <Label>Комментарий</Label>
            <Textarea
              rows={2}
              placeholder="О чём договорились, что подготовить"
              value={form.note}
              onChange={(event) => setForm((prev) => ({ ...prev, note: event.target.value }))}
            />
          </div>

          <DialogFooter className="gap-2 sm:gap-2">
            <Button type="button" variant="ghost" onClick={() => setDialogOpen(false)} disabled={pending}>
              Отмена
            </Button>
            <Button type="submit" disabled={pending || !form.clientId}>
              {pending ? 'Сохраняем…' : 'Записать'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
