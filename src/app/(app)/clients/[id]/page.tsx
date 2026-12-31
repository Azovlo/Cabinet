import { notFound } from 'next/navigation';
import { ClientDetail } from '@/components/client-detail';
import { requireUser } from '@/lib/auth';
import { readDb } from '@/lib/db';

export default async function ClientPage({ params }: { params: Promise<{ id: string }> }) {
  await requireUser();
  const { id } = await params;
  const db = await readDb();

  const client = db.clients.find((item) => item.id === id);
  if (!client) notFound();

  const appointments = db.appointments.filter((item) => item.clientId === id);
  const done = appointments
    .filter((item) => item.status === 'done')
    .sort((a, b) => a.startsAt.localeCompare(b.startsAt));

  const intervals: number[] = [];
  for (let index = 1; index < done.length; index += 1) {
    intervals.push(
      Math.round((new Date(done[index].startsAt).getTime() - new Date(done[index - 1].startsAt).getTime()) / 86400000)
    );
  }

  return (
    <ClientDetail
      client={client}
      appointments={appointments}
      documents={db.documents.filter((item) => item.clientId === id)}
      interactions={db.interactions.filter((item) => item.clientId === id)}
      transactions={db.transactions.filter((item) => item.clientId === id)}
      tasks={db.tasks.filter((item) => item.clientId === id)}
      services={db.services}
      visits={done.length}
      ltv={db.transactions.filter((item) => item.clientId === id).reduce((sum, item) => sum + item.amount, 0)}
      avgIntervalDays={intervals.length ? Math.round(intervals.reduce((sum, value) => sum + value, 0) / intervals.length) : null}
    />
  );
}
