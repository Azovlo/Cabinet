import { ProfileSettings } from '@/components/profile-settings';
import { requireUser } from '@/lib/auth';
import { readDb } from '@/lib/db';
import type { Role } from '@/lib/types';

export default async function ProfilePage() {
  const user = await requireUser();
  const db = await readDb();

  return (
    <ProfileSettings
      user={{ name: user.name, email: user.email, role: user.role as Role }}
      company={db.company}
    />
  );
}
