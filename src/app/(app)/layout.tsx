import { AppShell } from '@/components/app-shell';
import { Aurora } from '@/components/aurora';
import { requireUser, toPublicUser } from '@/lib/auth';

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const employee = await requireUser();

  return (
    <>
      <Aurora />
      <AppShell user={toPublicUser(employee)}>{children}</AppShell>
    </>
  );
}
