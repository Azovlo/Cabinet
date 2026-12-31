import { notFound } from 'next/navigation';
import { ClientDetail } from '@/components/client-detail';
import { requireUser } from '@/lib/auth';
import { readDb } from '@/lib/db';

export default async function ClientDetailPage({ params }: { params: Promise<{ id: string }> }) {
  await requireUser();
  const { id } = await params;
  const db = await readDb();
  const client = db.clients.find((item) => item.id === id);
  if (!client) notFound();

  const documents = db.documents
    .filter((document) => document.clientId === id)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const interactions = db.interactions
    .filter((interaction) => interaction.clientId === id)
    .sort((a, b) => a.createdAt.localeCompare(b.createdAt));
  const transactions = db.transactions
    .filter((txn) => txn.clientId === id)
    .sort((a, b) => b.date.localeCompare(a.date));

  return (
    <ClientDetail
      client={client}
      documents={documents}
      interactions={interactions}
      transactions={transactions}
      employees={db.employees.map(({ id: employeeId, name }) => ({ id: employeeId, name }))}
    />
  );
}
