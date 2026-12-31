'use server';

import { revalidatePath } from 'next/cache';
import { checkPassword, requireUser } from '@/lib/auth';
import { updateDb } from '@/lib/db';
import { companySchema, firstError, type ActionState, type CompanyInput } from '@/lib/inputs';
import { hashPassword } from '@/lib/password';

export async function updateProfileAction(name: string, email: string): Promise<ActionState> {
  const user = await requireUser();
  const trimmedName = name.trim();
  const trimmedEmail = email.trim().toLowerCase();
  if (trimmedName.length < 2) return { ok: false, error: 'Укажите имя' };
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(trimmedEmail)) return { ok: false, error: 'Некорректный email' };

  const updated = await updateDb((db) => {
    if (db.employees.some((employee) => employee.id !== user.id && employee.email.toLowerCase() === trimmedEmail)) {
      return false;
    }
    const employee = db.employees.find((item) => item.id === user.id);
    if (!employee) return false;
    employee.name = trimmedName;
    employee.email = trimmedEmail;
    return true;
  });

  if (!updated) return { ok: false, error: 'Этот email уже занят другим сотрудником' };
  revalidatePath('/profile');
  revalidatePath('/');
  return { ok: true };
}

export async function changePasswordAction(current: string, next: string): Promise<ActionState> {
  const user = await requireUser();
  if (!checkPassword(user, current)) return { ok: false, error: 'Текущий пароль неверен' };
  if (next.length < 8) return { ok: false, error: 'Новый пароль — минимум 8 символов' };
  if (next === current) return { ok: false, error: 'Новый пароль совпадает с текущим' };

  const { salt, hash } = hashPassword(next);
  await updateDb((db) => {
    const employee = db.employees.find((item) => item.id === user.id);
    if (employee) {
      employee.passwordSalt = salt;
      employee.passwordHash = hash;
    }
  });

  revalidatePath('/profile');
  return { ok: true };
}

export async function updateCompanyAction(input: CompanyInput): Promise<ActionState> {
  const user = await requireUser();
  if (user.role !== 'admin') return { ok: false, error: 'Реквизиты компании меняет только администратор' };

  const parsed = companySchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: firstError(parsed.error) };

  await updateDb((db) => {
    db.company = { ...db.company, ...parsed.data };
  });

  revalidatePath('/profile');
  revalidatePath('/documents/generate');
  return { ok: true };
}
