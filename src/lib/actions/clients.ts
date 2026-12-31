'use server';

import { revalidatePath } from 'next/cache';
import { requireUser } from '@/lib/auth';
import { newId, updateDb } from '@/lib/db';
import { clientInputSchema, firstError, type ClientInput } from '@/lib/inputs';
import type { ClientStatus, InteractionKind } from '@/lib/types';

export interface MutationResult {
  ok: boolean;
  error?: string;
  id?: string;
}

function parseTags(value: string) {
  return value
    .split(',')
    .map((tag) => tag.trim())
    .filter(Boolean)
    .slice(0, 6);
}

export async function createClientAction(input: ClientInput): Promise<MutationResult> {
  const user = await requireUser();
  const parsed = clientInputSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: firstError(parsed.error) };

  const id = newId('cl');
  const now = new Date().toISOString();
  await updateDb((db) => {
    db.clients.unshift({
      ...parsed.data,
      tags: parseTags(parsed.data.tags),
      id,
      ownerId: parsed.data.ownerId || user.id,
      createdAt: now,
      updatedAt: now,
    });
    db.interactions.unshift({
      id: newId('int'),
      clientId: id,
      kind: 'note',
      summary: `Карточка создана: ${user.name}.`,
      author: 'employee',
      employeeId: user.id,
      createdAt: now,
    });
  });

  revalidatePath('/clients');
  revalidatePath('/dashboard');
  return { ok: true, id };
}

export async function updateClientAction(clientId: string, input: ClientInput): Promise<MutationResult> {
  await requireUser();
  const parsed = clientInputSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: firstError(parsed.error) };

  const updated = await updateDb((db) => {
    const client = db.clients.find((item) => item.id === clientId);
    if (!client) return false;
    Object.assign(client, parsed.data, {
      tags: parseTags(parsed.data.tags),
      updatedAt: new Date().toISOString(),
    });
    return true;
  });

  if (!updated) return { ok: false, error: 'Клиент не найден' };
  revalidatePath('/clients');
  revalidatePath(`/clients/${clientId}`);
  revalidatePath('/dashboard');
  return { ok: true, id: clientId };
}

export async function setClientStatusAction(clientId: string, status: ClientStatus): Promise<MutationResult> {
  await requireUser();
  const updated = await updateDb((db) => {
    const client = db.clients.find((item) => item.id === clientId);
    if (!client) return false;
    client.status = status;
    client.updatedAt = new Date().toISOString();
    return true;
  });
  if (!updated) return { ok: false, error: 'Клиент не найден' };
  revalidatePath('/clients');
  revalidatePath(`/clients/${clientId}`);
  revalidatePath('/dashboard');
  return { ok: true, id: clientId };
}

export async function deleteClientAction(clientId: string): Promise<MutationResult> {
  const user = await requireUser();
  if (user.role !== 'admin') {
    return { ok: false, error: 'Удалять клиентов может только администратор' };
  }
  const deleted = await updateDb((db) => {
    const index = db.clients.findIndex((item) => item.id === clientId);
    if (index === -1) return false;
    db.clients.splice(index, 1);
    db.appointments = db.appointments.filter((item) => item.clientId !== clientId);
    db.documents = db.documents.filter((item) => item.clientId !== clientId);
    db.interactions = db.interactions.filter((item) => item.clientId !== clientId);
    db.transactions = db.transactions.filter((item) => item.clientId !== clientId);
    db.tasks = db.tasks.filter((item) => item.clientId !== clientId);
    return true;
  });

  if (!deleted) return { ok: false, error: 'Клиент не найден' };
  revalidatePath('/clients');
  revalidatePath('/dashboard');
  revalidatePath('/schedule');
  revalidatePath('/analytics');
  return { ok: true, id: clientId };
}

export async function addInteractionAction(
  clientId: string,
  summary: string,
  kind: InteractionKind = 'message',
  author: 'employee' | 'client' = 'employee'
): Promise<MutationResult> {
  const user = await requireUser();
  const text = summary.trim();
  if (!text) return { ok: false, error: 'Введите текст' };

  const added = await updateDb((db) => {
    const client = db.clients.find((item) => item.id === clientId);
    if (!client) return false;
    db.interactions.push({
      id: newId('int'),
      clientId,
      kind,
      summary: text,
      author,
      employeeId: author === 'employee' ? user.id : null,
      createdAt: new Date().toISOString(),
    });
    client.updatedAt = new Date().toISOString();
    return true;
  });

  if (!added) return { ok: false, error: 'Клиент не найден' };
  revalidatePath(`/clients/${clientId}`);
  revalidatePath('/dashboard');
  return { ok: true };
}

export async function addTransactionAction(
  clientId: string,
  description: string,
  amount: number
): Promise<MutationResult> {
  await requireUser();
  const text = description.trim();
  if (!text) return { ok: false, error: 'Укажите назначение платежа' };
  if (!Number.isFinite(amount) || amount === 0) return { ok: false, error: 'Укажите сумму' };

  const added = await updateDb((db) => {
    const client = db.clients.find((item) => item.id === clientId);
    if (!client) return false;
    db.transactions.push({
      id: newId('txn'),
      clientId,
      description: text,
      amount,
      currency: 'RUB',
      date: new Date().toISOString(),
      documentId: null,
      appointmentId: null,
    });
    return true;
  });

  if (!added) return { ok: false, error: 'Клиент не найден' };
  revalidatePath(`/clients/${clientId}`);
  revalidatePath('/dashboard');
  revalidatePath('/analytics');
  return { ok: true };
}
