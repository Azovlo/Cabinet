import { ProfileSettings } from '@/components/profile-settings';
import { requireUser } from '@/lib/auth';
import { readDb } from '@/lib/db';
import type { Role } from '@/lib/types';

export default async function ProfilePage() {
  const user = await requireUser();
  const db = await readDb();

  return (
    <div className="space-y-6">
      <header className="fade-up">
        <p className="text-sm text-muted-foreground">настройки</p>
        <h1 className="mt-1 font-headline text-3xl font-semibold tracking-tight">Профиль и реквизиты</h1>
        <p className="mt-2 max-w-2xl text-sm text-muted-foreground">
          Эти данные попадают в документы клиентам. Пароль и почта — для входа в кабинет.
        </p>
      </header>
      <div className="fade-up" style={{ animationDelay: '60ms' }}>
        <ProfileSettings
          user={{ name: user.name, email: user.email, role: user.role as Role }}
          company={db.company}
        />
      </div>
    </div>
  );
}
