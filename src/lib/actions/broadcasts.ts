'use server';

import { revalidatePath } from 'next/cache';
import { requireUser } from '@/lib/auth';
import { newId, readDb, updateDb } from '@/lib/db';
import { getWhatsAppConfig, sendWhatsAppMessage } from '@/lib/whatsapp-server';
import { prepareRecipients, statsOf, type BroadcastAudience, type BroadcastStats } from '@/lib/whatsapp';
import type { BroadcastStatus } from '@/lib/types';

export type { BroadcastStats };

export interface BroadcastMutationResult {
  ok: boolean;
  error?: string;
  id?: string;
}

export interface SendBatchResult extends BroadcastMutationResult {
  processed: number;
  remaining: number;
  stats?: BroadcastStats;
  automatic: boolean;
}

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

export async function createBroadcastAction(input: {
  title: string;
  body: string;
  audience: BroadcastAudience;
}): Promise<BroadcastMutationResult> {
  const user = await requireUser();
  const title = input.title.trim();
  const body = input.body.trim();
  if (title.length < 2) return { ok: false, error: 'Придумайте название рассылки' };
  if (body.length < 5) return { ok: false, error: 'Текст сообщения слишком короткий' };

  const config = getWhatsAppConfig();
  const id = newId('bc');
  const now = new Date().toISOString();

  const created = await updateDb((db) => {
    const prepared = prepareRecipients(db.clients, input.audience, body, {
      signature: db.whatsapp?.signature,
    });
    if (!prepared.length) return 0;

    db.broadcasts.unshift({
      id,
      title,
      body,
      audience: input.audience,
      status: 'draft',
      mode: config.mode,
      createdById: user.id,
      createdAt: now,
      finishedAt: null,
    });

    prepared.forEach((row) => {
      db.broadcastRecipients.push({
        id: newId('bcr'),
        broadcastId: id,
        clientId: row.clientId,
        name: row.name,
        phone: row.phone,
        text: row.text,
        status: row.status,
        skipReason: row.skipReason,
        error: '',
        providerId: '',
        sentAt: null,
      });
    });

    return prepared.length;
  });

  if (!created) return { ok: false, error: 'В выбранной аудитории нет клиентов с телефоном' };

  revalidatePath('/broadcasts');
  return { ok: true, id };
}

export async function sendBatchAction(broadcastId: string, limit = 5): Promise<SendBatchResult> {
  await requireUser();
  const config = getWhatsAppConfig();
  if (!config.automatic) {
    return {
      ok: false,
      error: 'Сейчас режим «через WhatsApp Web»: отправляйте по ссылкам вручную.',
      processed: 0,
      remaining: 0,
      automatic: false,
    };
  }

  const db = await readDb();
  const broadcast = db.broadcasts.find((item) => item.id === broadcastId);
  if (!broadcast) return { ok: false, error: 'Рассылка не найдена', processed: 0, remaining: 0, automatic: true };
  if (broadcast.status === 'cancelled') {
    return { ok: false, error: 'Рассылка отменена', processed: 0, remaining: 0, automatic: true };
  }

  const pending = db.broadcastRecipients
    .filter((item) => item.broadcastId === broadcastId && item.status === 'pending')
    .slice(0, Math.max(1, Math.min(limit, 10)));

  const throttle = Math.max(0, Math.min(db.whatsapp?.throttleMs ?? 1500, 10_000));
  const results: { id: string; status: 'sent' | 'failed'; error: string; providerId: string }[] = [];

  for (const [index, recipient] of pending.entries()) {
    if (index > 0) await sleep(throttle);
    const result = await sendWhatsAppMessage({ phone: recipient.phone, text: recipient.text });
    results.push({
      id: recipient.id,
      status: result.ok ? 'sent' : 'failed',
      error: result.ok ? '' : result.error ?? 'Не удалось отправить',
      providerId: result.providerId ?? '',
    });
  }

  const stats = await updateDb((current) => {
    const now = new Date().toISOString();
    results.forEach((result) => {
      const recipient = current.broadcastRecipients.find((item) => item.id === result.id);
      if (!recipient) return;
      recipient.status = result.status;
      recipient.error = result.error;
      recipient.providerId = result.providerId;
      recipient.sentAt = result.status === 'sent' ? now : null;

      if (result.status === 'sent') {
        current.interactions.push({
          id: newId('int'),
          clientId: recipient.clientId,
          kind: 'message',
          summary: recipient.text.slice(0, 800),
          author: 'employee',
          employeeId: broadcast.createdById,
          createdAt: now,
        });
      }
    });

    const rows = current.broadcastRecipients.filter((item) => item.broadcastId === broadcastId);
    const nextStats = statsOf(rows);
    const target = current.broadcasts.find((item) => item.id === broadcastId);
    if (target) {
      const status: BroadcastStatus = nextStats.pending === 0 ? 'done' : 'sending';
      target.status = status;
      target.finishedAt = status === 'done' ? now : null;
    }
    return nextStats;
  });

  revalidatePath('/broadcasts');
  revalidatePath(`/broadcasts/${broadcastId}`);
  return { ok: true, processed: results.length, remaining: stats.pending, stats, automatic: true };
}

/** Link mode: the user opens WhatsApp and confirms that the message went out. */
export async function markRecipientSentAction(recipientId: string): Promise<BroadcastMutationResult> {
  const user = await requireUser();
  const result = await updateDb((db) => {
    const recipient = db.broadcastRecipients.find((item) => item.id === recipientId);
    if (!recipient) return null;
    if (recipient.status === 'sent') return recipient.broadcastId;

    const now = new Date().toISOString();
    recipient.status = 'sent';
    recipient.error = '';
    recipient.sentAt = now;
    db.interactions.push({
      id: newId('int'),
      clientId: recipient.clientId,
      kind: 'message',
      summary: recipient.text.slice(0, 800),
      author: 'employee',
      employeeId: user.id,
      createdAt: now,
    });

    const rows = db.broadcastRecipients.filter((item) => item.broadcastId === recipient.broadcastId);
    const stats = statsOf(rows);
    const broadcast = db.broadcasts.find((item) => item.id === recipient.broadcastId);
    if (broadcast) {
      broadcast.status = stats.pending === 0 ? 'done' : 'sending';
      broadcast.finishedAt = stats.pending === 0 ? now : null;
    }
    return recipient.broadcastId;
  });

  if (!result) return { ok: false, error: 'Получатель не найден' };
  revalidatePath('/broadcasts');
  revalidatePath(`/broadcasts/${result}`);
  revalidatePath('/dashboard');
  return { ok: true, id: result };
}

export async function cancelBroadcastAction(broadcastId: string): Promise<BroadcastMutationResult> {
  await requireUser();
  const cancelled = await updateDb((db) => {
    const broadcast = db.broadcasts.find((item) => item.id === broadcastId);
    if (!broadcast) return false;
    broadcast.status = 'cancelled';
    broadcast.finishedAt = new Date().toISOString();
    db.broadcastRecipients
      .filter((item) => item.broadcastId === broadcastId && item.status === 'pending')
      .forEach((item) => {
        item.status = 'skipped';
        item.skipReason = 'cancelled';
      });
    return true;
  });

  if (!cancelled) return { ok: false, error: 'Рассылка не найдена' };
  revalidatePath('/broadcasts');
  revalidatePath(`/broadcasts/${broadcastId}`);
  return { ok: true, id: broadcastId };
}

export async function retryFailedAction(broadcastId: string): Promise<BroadcastMutationResult> {
  await requireUser();
  const retried = await updateDb((db) => {
    const broadcast = db.broadcasts.find((item) => item.id === broadcastId);
    if (!broadcast) return 0;
    let count = 0;
    db.broadcastRecipients
      .filter((item) => item.broadcastId === broadcastId && item.status === 'failed')
      .forEach((item) => {
        item.status = 'pending';
        item.error = '';
        count += 1;
      });
    if (count) {
      broadcast.status = 'draft';
      broadcast.finishedAt = null;
    }
    return count;
  });

  if (!retried) return { ok: false, error: 'Нет неудачных отправок' };
  revalidatePath('/broadcasts');
  revalidatePath(`/broadcasts/${broadcastId}`);
  return { ok: true, id: broadcastId };
}

export async function updateWhatsAppSettingsAction(input: {
  signature: string;
  quietFrom: number;
  quietTo: number;
  throttleMs: number;
}): Promise<BroadcastMutationResult> {
  await requireUser();
  await updateDb((db) => {
    db.whatsapp = {
      signature: input.signature.trim().slice(0, 120),
      quietFrom: Math.max(0, Math.min(23, Math.round(input.quietFrom))),
      quietTo: Math.max(0, Math.min(23, Math.round(input.quietTo))),
      throttleMs: Math.max(300, Math.min(10_000, Math.round(input.throttleMs))),
    };
  });
  revalidatePath('/broadcasts');
  revalidatePath('/profile');
  return { ok: true };
}

export async function setClientOptOutAction(clientId: string, optOut: boolean): Promise<BroadcastMutationResult> {
  await requireUser();
  const updated = await updateDb((db) => {
    const client = db.clients.find((item) => item.id === clientId);
    if (!client) return false;
    client.whatsappOptOut = optOut;
    client.updatedAt = new Date().toISOString();
    return true;
  });
  if (!updated) return { ok: false, error: 'Клиент не найден' };
  revalidatePath(`/clients/${clientId}`);
  revalidatePath('/clients');
  revalidatePath('/broadcasts');
  return { ok: true };
}
