'use server';

import { revalidatePath } from 'next/cache';
import { requireUser } from '@/lib/auth';
import { newId, readDb, updateDb } from '@/lib/db';
import { isValidPhone, normalizePhone } from '@/lib/whatsapp';
import type { ClientSource } from '@/lib/types';

export interface ImportContactsResult {
  ok: boolean;
  created: number;
  skipped: number;
  error?: string;
}

export async function importContactsAction(
  rows: { name: string; phone: string; tags: string; note?: string }[],
  options: { source?: ClientSource; status?: 'active' | 'lead' | 'paused' } = {}
): Promise<ImportContactsResult> {
  const user = await requireUser();
  if (!rows.length) return { ok: false, created: 0, skipped: 0, error: 'Нет строк для импорта' };

  const result = await updateDb((db) => {
    const known = new Set(db.clients.map((client) => normalizePhone(client.phone)).filter(Boolean));
    const now = new Date().toISOString();
    let created = 0;
    let skipped = 0;

    rows.forEach((row) => {
      const phone = normalizePhone(row.phone);
      if (!isValidPhone(phone) || known.has(phone)) {
        skipped += 1;
        return;
      }
      known.add(phone);

      const tags = row.tags
        .split(',')
        .map((tag) => tag.trim())
        .filter(Boolean)
        .slice(0, 6);
      if (!tags.includes('импорт')) tags.push('импорт');

      db.clients.unshift({
        id: newId('cl'),
        name: row.name.trim() || `Клиент ${phone.slice(-4)}`,
        phone,
        email: '',
        telegram: '',
        birthDate: '',
        source: options.source ?? 'other',
        tags,
        status: options.status ?? 'lead',
        note: row.note?.trim() || 'Добавлен импортом базы номеров.',
        whatsappOptOut: false,
        ownerId: user.id,
        createdAt: now,
        updatedAt: now,
      });
      created += 1;
    });

    return { created, skipped };
  });

  revalidatePath('/clients');
  revalidatePath('/broadcasts');
  revalidatePath('/dashboard');

  if (!result.created) {
    return {
      ok: false,
      created: 0,
      skipped: result.skipped,
      error: 'Все номера уже есть в базе или некорректны',
    };
  }
  return { ok: true, created: result.created, skipped: result.skipped };
}

export async function countContactsAction(): Promise<{ clients: number; withPhone: number; optOut: number }> {
  await requireUser();
  const db = await readDb();
  return {
    clients: db.clients.length,
    withPhone: db.clients.filter((client) => isValidPhone(normalizePhone(client.phone))).length,
    optOut: db.clients.filter((client) => client.whatsappOptOut).length,
  };
}
