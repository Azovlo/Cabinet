'use server';

import { revalidatePath } from 'next/cache';
import { requireUser } from '@/lib/auth';
import { estimateAmount, suggestDocumentFields, type FieldSuggestion } from '@/lib/assistant';
import { newId, nextDocumentNumber, readDb, updateDb } from '@/lib/db';
import { documentInputSchema, firstError, type DocumentInput } from '@/lib/inputs';
import { getTemplate, renderTemplate } from '@/lib/templates';
import type { DocStatus, TemplateId } from '@/lib/types';

export interface CreateDocumentResult {
  ok: boolean;
  error?: string;
  id?: string;
}

export async function createDocumentAction(input: DocumentInput): Promise<CreateDocumentResult> {
  const user = await requireUser();
  const parsed = documentInputSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: firstError(parsed.error) };

  const data = parsed.data;
  const db = await readDb();
  const client = db.clients.find((item) => item.id === data.clientId);
  if (!client) return { ok: false, error: 'Клиент не найден' };

  const meta = getTemplate(data.template);
  const number = nextDocumentNumber(db, meta.prefix);
  const now = new Date().toISOString();
  const id = newId('doc');

  await updateDb((state) => {
    state.documents.unshift({
      id,
      number,
      title: data.title,
      template: data.template,
      clientId: data.clientId,
      status: 'draft',
      amount: data.amount,
      currency: 'RUB',
      dueDate: new Date(data.dueDate).toISOString(),
      content: renderTemplate({
        template: data.template,
        client,
        company: state.company,
        amount: data.amount,
        number,
        date: now,
        dueDate: new Date(data.dueDate).toISOString(),
        notes: data.notes,
      }),
      createdById: user.id,
      createdAt: now,
      updatedAt: now,
    });
  });

  revalidatePath('/documents');
  revalidatePath('/dashboard');
  revalidatePath(`/clients/${data.clientId}`);
  revalidatePath('/analytics');
  return { ok: true, id };
}

export async function updateDocumentStatusAction(documentId: string, status: DocStatus): Promise<{ ok: boolean; error?: string }> {
  const user = await requireUser();
  const updated = await updateDb((db) => {
    const document = db.documents.find((item) => item.id === documentId);
    if (!document) return null;
    document.status = status;
    document.updatedAt = new Date().toISOString();

    if (status === 'paid' && document.amount > 0) {
      const alreadyBooked = db.transactions.some((txn) => txn.documentId === document.id);
      if (!alreadyBooked) {
        db.transactions.push({
          id: newId('txn'),
          clientId: document.clientId,
          description: `Оплата по документу ${document.number}`,
          amount: document.amount,
          currency: document.currency,
          date: new Date().toISOString(),
          documentId: document.id,
          appointmentId: null,
        });
      }
    }
    return { clientId: document.clientId, id: document.id };
  });

  if (!updated) return { ok: false, error: 'Документ не найден' };
  revalidatePath('/documents');
  revalidatePath(`/documents/${updated.id}`);
  revalidatePath(`/clients/${updated.clientId}`);
  revalidatePath('/dashboard');
  revalidatePath('/analytics');
  return { ok: true };
}

export async function deleteDocumentAction(documentId: string): Promise<{ ok: boolean; error?: string }> {
  const user = await requireUser();
  if (user.role !== 'admin') return { ok: false, error: 'Удалять документы может только администратор' };

  const removed = await updateDb((db) => {
    const index = db.documents.findIndex((item) => item.id === documentId);
    if (index === -1) return null;
    const [document] = db.documents.splice(index, 1);
    return document;
  });

  if (!removed) return { ok: false, error: 'Документ не найден' };
  revalidatePath('/documents');
  revalidatePath(`/clients/${removed.clientId}`);
  revalidatePath('/dashboard');
  revalidatePath('/analytics');
  return { ok: true };
}

export interface SuggestionsResult {
  suggestions: FieldSuggestion[];
  estimate: number;
  documentsCount: number;
  paidTotal: number;
}

export async function getDocumentSuggestionsAction(
  clientId: string,
  template: TemplateId
): Promise<SuggestionsResult> {
  await requireUser();
  const db = await readDb();
  const client = db.clients.find((item) => item.id === clientId);
  if (!client) {
    return { suggestions: [], estimate: 0, documentsCount: 0, paidTotal: 0 };
  }
  const clientDocuments = db.documents.filter((document) => document.clientId === clientId);
  const visitsCount = db.appointments.filter(
    (appointment) => appointment.clientId === clientId && appointment.status === 'done'
  ).length;
  const paidTotal = db.transactions
    .filter((txn) => txn.clientId === clientId)
    .reduce((sum, txn) => sum + txn.amount, 0);

  return {
    suggestions: suggestDocumentFields({
      client,
      template,
      documentsCount: clientDocuments.length,
      paidTotal,
      visitsCount,
    }),
    estimate: estimateAmount(template, client, visitsCount),
    documentsCount: clientDocuments.length,
    paidTotal,
  };
}
