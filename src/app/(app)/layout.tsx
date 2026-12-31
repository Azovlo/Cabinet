import { AppShell } from '@/components/app-shell';
import { requireUser, toPublicUser } from '@/lib/auth';

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const employee = await requireUser();

  return <AppShell user={toPublicUser(employee)}>{children}</AppShell>;
}
