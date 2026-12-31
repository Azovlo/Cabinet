'use server';

import { revalidatePath } from 'next/cache';
import { requireUser } from '@/lib/auth';
import { newId, updateDb } from '@/lib/db';
import { appointmentInputSchema, firstError, type AppointmentInput } from '@/lib/inputs';
import type { AppointmentStatus } from '@/lib/types';
import { formatDateTime, relativeDay } from '@/lib/format';

export interface AppointmentResult {
  ok: boolean;
  error?: string;
  id?: string;
}

function touch(paths: string[], clientId?: string) {
  paths.forEach((path) => revalidatePath(path));
  if (clientId) revalidatePath(`/clients/${clientId}`);
}

export async function createAppointmentAction(input: AppointmentInput): Promise<AppointmentResult> {
  const user = await requireUser();
  const parsed = appointmentInputSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: firstError(parsed.error) };

  const data = parsed.data;
  const id = newId('apt');
  const startsAt = new Date(data.startsAt);

  const result = await updateDb((db) => {
    const client = db.clients.find((item) => item.id === data.clientId);
    const service = db.services.find((item) => item.id === data.serviceId);
    if (!client || !service) return null;

    db.appointments.push({
      id,
      clientId: client.id,
      serviceId: service.id,
      serviceName: service.name,
      startsAt: startsAt.toISOString(),
      durationMin: service.durationMin,
      price: data.price,
      status: 'planned',
      note: data.note,
      createdById: user.id,
      createdAt: new Date().toISOString(),
    });

    db.interactions.push({
      id: newId('int'),
      clientId: client.id,
      kind: 'meeting',
      summary: `Запись: ${service.name}, ${formatDateTime(startsAt.toISOString())}.`,
      author: 'employee',
      employeeId: user.id,
      createdAt: new Date().toISOString(),
    });

    if (client.status === 'lead') client.status = 'active';
    client.updatedAt = new Date().toISOString();
    return client.id;
  });

  if (!result) return { ok: false, error: 'Клиент или услуга не найдены' };
  touch(['/dashboard', '/schedule', '/clients'], result);
  return { ok: true, id };
}

export async function setAppointmentStatusAction(
  appointmentId: string,
  status: AppointmentStatus
): Promise<AppointmentResult> {
  const user = await requireUser();

  const result = await updateDb((db) => {
    const appointment = db.appointments.find((item) => item.id === appointmentId);
    if (!appointment) return null;

    appointment.status = status;
    const client = db.clients.find((item) => item.id === appointment.clientId);

    if (status === 'done') {
      const alreadyPaid = db.transactions.some((txn) => txn.appointmentId === appointment.id);
      if (!alreadyPaid && appointment.price > 0) {
        db.transactions.push({
          id: newId('txn'),
          clientId: appointment.clientId,
          description: `Оплата · ${appointment.serviceName}`,
          amount: appointment.price,
          currency: 'RUB',
          date: appointment.startsAt,
          documentId: null,
          appointmentId: appointment.id,
        });
      }
      db.interactions.push({
        id: newId('int'),
        clientId: appointment.clientId,
        kind: 'note',
        summary: `Встреча проведена: ${appointment.serviceName}, ${relativeDay(appointment.startsAt)}.`,
        author: 'employee',
        employeeId: user.id,
        createdAt: new Date().toISOString(),
      });
      if (client) client.updatedAt = new Date().toISOString();
    }

    if (status === 'no_show') {
      db.interactions.push({
        id: newId('int'),
        clientId: appointment.clientId,
        kind: 'note',
        summary: `Клиент не пришёл: ${appointment.serviceName}, ${formatDateTime(appointment.startsAt)}.`,
        author: 'employee',
        employeeId: user.id,
        createdAt: new Date().toISOString(),
      });
    }

    return appointment.clientId;
  });

  if (!result) return { ok: false, error: 'Запись не найдена' };
  touch(['/dashboard', '/schedule', '/clients', '/analytics'], result);
  return { ok: true, id: appointmentId };
}

export async function deleteAppointmentAction(appointmentId: string): Promise<AppointmentResult> {
  await requireUser();
  const result = await updateDb((db) => {
    const index = db.appointments.findIndex((item) => item.id === appointmentId);
    if (index === -1) return null;
    const [removed] = db.appointments.splice(index, 1);
    return removed.clientId;
  });
  if (!result) return { ok: false, error: 'Запись не найдена' };
  touch(['/dashboard', '/schedule', '/clients'], result);
  return { ok: true };
}
