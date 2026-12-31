'use client';

import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { Check, Plus, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useToast } from '@/hooks/use-toast';
import { createTaskAction, deleteTaskAction, toggleTaskAction } from '@/lib/actions/tasks';
import { formatDateTime, isSameDay, relativeDay } from '@/lib/format';
import type { Task } from '@/lib/types';
import { cn } from '@/lib/utils';

interface Props {
  tasks: Task[];
  clients: { id: string; name: string }[];
  fixedClientId?: string;
  showClient?: boolean;
}

export function TaskList({ tasks, clients, fixedClientId, showClient = true }: Props) {
  const router = useRouter();
  const { toast } = useToast();
  const [pending, startTransition] = useTransition();
  const [title, setTitle] = useState('');
  const [dueAt, setDueAt] = useState(() => {
    const date = new Date();
    date.setHours(18, 0, 0, 0);
    return date.toISOString();
  });
  const [clientId, setClientId] = useState(fixedClientId ?? '');

  const clientName = (id: string | null) => clients.find((client) => client.id === id)?.name;

  const add = (event: React.FormEvent) => {
    event.preventDefault();
    if (!title.trim()) return;
    startTransition(async () => {
      const result = await createTaskAction({ title, dueAt, clientId: fixedClientId ?? clientId });
      if (!result.ok) {
        toast({ title: 'Не удалось добавить', description: result.error, variant: 'destructive' });
        return;
      }
      setTitle('');
      router.refresh();
    });
  };

  const toggle = (task: Task) =>
    startTransition(async () => {
      const result = await toggleTaskAction(task.id);
      if (!result.ok) toast({ title: 'Ошибка', description: result.error, variant: 'destructive' });
      else router.refresh();
    });

  const remove = (task: Task) =>
    startTransition(async () => {
      const result = await deleteTaskAction(task.id);
      if (!result.ok) toast({ title: 'Ошибка', description: result.error, variant: 'destructive' });
      else {
        toast({ title: 'Задача удалена' });
        router.refresh();
      }
    });

  const sorted = [...tasks].sort((a, b) => Number(a.done) - Number(b.done) || a.dueAt.localeCompare(b.dueAt));

  return (
    <div className="space-y-4">
      <form onSubmit={add} className="flex flex-col gap-2 sm:flex-row">
        <Input
          value={title}
          onChange={(event) => setTitle(event.target.value)}
          placeholder="Что нужно сделать…"
          className="flex-1 bg-background/40"
        />
        {showClient && !fixedClientId && (
          <Select value={clientId || 'none'} onValueChange={(value) => setClientId(value === 'none' ? '' : value)}>
            <SelectTrigger className="sm:w-44">
              <SelectValue placeholder="Клиент" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="none">Без клиента</SelectItem>
              {clients.map((client) => (
                <SelectItem key={client.id} value={client.id}>
                  {client.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        )}
        <Button type="submit" disabled={pending} className="gap-1.5">
          <Plus className="h-4 w-4" /> Добавить
        </Button>
      </form>

      <ul className="space-y-2">
        {sorted.length === 0 && <li className="py-6 text-center text-sm text-muted-foreground">Задач нет — и это хорошо.</li>}
        {sorted.map((task) => {
          const overdue = !task.done && new Date(task.dueAt).getTime() < Date.now();
          return (
            <li
              key={task.id}
              className={cn(
                'group flex items-start gap-3 rounded-xl border border-white/5 bg-white/[0.03] px-3 py-2.5 transition-all hover:border-primary/30 hover:bg-white/[0.06]',
                task.done && 'opacity-50'
              )}
            >
              <button
                type="button"
                onClick={() => toggle(task)}
                disabled={pending}
                aria-label={task.done ? 'Снять отметку' : 'Готово'}
                className={cn(
                  'mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-md border transition-all',
                  task.done
                    ? 'border-emerald-400/60 bg-emerald-400/20 text-emerald-300'
                    : 'border-white/20 text-transparent hover:border-primary/60'
                )}
              >
                <Check className="h-3 w-3" />
              </button>
              <div className="min-w-0 flex-1">
                <p className={cn('text-sm leading-snug', task.done && 'line-through')}>{task.title}</p>
                <p className="mt-0.5 flex flex-wrap items-center gap-x-2 text-xs text-muted-foreground">
                  <span className={cn(overdue && 'text-rose-300')}>
                    {isSameDay(task.dueAt, new Date()) ? 'сегодня' : relativeDay(task.dueAt)} · {formatDateTime(task.dueAt)}
                  </span>
                  {showClient && clientName(task.clientId) && <span>· {clientName(task.clientId)}</span>}
                </p>
              </div>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                onClick={() => remove(task)}
                disabled={pending}
                className="h-7 w-7 opacity-0 transition-opacity group-hover:opacity-100"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </Button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
