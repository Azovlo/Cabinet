'use server';

import { redirect } from 'next/navigation';
import { checkPassword, endSession, findEmployeeByEmail, startSession } from '@/lib/auth';
import type { ActionState } from '@/lib/inputs';

export async function loginAction(email: string, password: string): Promise<ActionState> {
  if (!email || !password) {
    return { ok: false, error: 'Введите email и пароль' };
  }
  const employee = await findEmployeeByEmail(email);
  if (!employee || !checkPassword(employee, password)) {
    return { ok: false, error: 'Неверный email или пароль' };
  }
  await startSession(employee.id);
  redirect('/dashboard');
}

export async function logoutAction(): Promise<void> {
  await endSession();
  redirect('/login');
}
