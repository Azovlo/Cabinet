'use server';

import { revalidatePath } from 'next/cache';
import { requireUser } from '@/lib/auth';
import { newId, updateDb } from '@/lib/db';
import { firstError, taskInputSchema, type TaskInput } from '@/lib/inputs';

export interface TaskResult {
  ok: boolean;
  error?: string;
  id?: string;
}

export async function createTaskAction(input: TaskInput): Promise<TaskResult> {
  const user = await requireUser();
  const parsed = taskInputSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: firstError(parsed.error) };

  const id = newId('task');
  await updateDb((db) => {
    db.tasks.unshift({
      id,
      clientId: parsed.data.clientId || null,
      title: parsed.data.title,
      dueAt: new Date(parsed.data.dueAt).toISOString(),
      done: false,
      assigneeId: user.id,
      createdAt: new Date().toISOString(),
    });
  });

  revalidatePath('/dashboard');
  revalidatePath('/schedule');
  if (parsed.data.clientId) revalidatePath(`/clients/${parsed.data.clientId}`);
  return { ok: true, id };
}

export async function toggleTaskAction(taskId: string): Promise<TaskResult> {
  await requireUser();
  const result = await updateDb((db) => {
    const task = db.tasks.find((item) => item.id === taskId);
    if (!task) return null;
    task.done = !task.done;
    return task.clientId;
  });
  if (result === null) return { ok: false, error: 'Задача не найдена' };
  revalidatePath('/dashboard');
  revalidatePath('/schedule');
  if (result) revalidatePath(`/clients/${result}`);
  return { ok: true, id: taskId };
}

export async function deleteTaskAction(taskId: string): Promise<TaskResult> {
  await requireUser();
  const result = await updateDb((db) => {
    const index = db.tasks.findIndex((item) => item.id === taskId);
    if (index === -1) return null;
    const [removed] = db.tasks.splice(index, 1);
    return removed.clientId;
  });
  if (result === null) return { ok: false, error: 'Задача не найдена' };
  revalidatePath('/dashboard');
  revalidatePath('/schedule');
  if (result) revalidatePath(`/clients/${result}`);
  return { ok: true };
}
