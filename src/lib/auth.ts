import crypto from 'node:crypto';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { readDb } from './db';
import { verifyPassword } from './password';
import type { Employee } from './types';

const COOKIE_NAME = 'cd_session';
const SESSION_TTL_SECONDS = 60 * 60 * 24 * 7;
const SECRET =
  process.env.AUTH_SECRET ??
  // Dev fallback only: set AUTH_SECRET in production.
  'clientdesk-local-dev-secret-please-change';

function sign(payload: string) {
  return crypto.createHmac('sha256', SECRET).update(payload).digest('base64url');
}

export function createSessionToken(employeeId: string) {
  const payload = Buffer.from(
    JSON.stringify({ sub: employeeId, exp: Date.now() + SESSION_TTL_SECONDS * 1000 })
  ).toString('base64url');
  return `${payload}.${sign(payload)}`;
}

export function readSessionToken(token: string | undefined): string | null {
  if (!token) return null;
  const [payload, signature] = token.split('.');
  if (!payload || !signature) return null;
  const expected = sign(payload);
  const a = Buffer.from(signature);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
  try {
    const data = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8')) as {
      sub?: string;
      exp?: number;
    };
    if (!data.sub || !data.exp || data.exp < Date.now()) return null;
    return data.sub;
  } catch {
    return null;
  }
}

export async function findEmployeeByEmail(email: string): Promise<Employee | undefined> {
  const db = await readDb();
  const normalized = email.trim().toLowerCase();
  return db.employees.find((employee) => employee.email.toLowerCase() === normalized);
}

export function checkPassword(employee: Employee, password: string) {
  return verifyPassword(password, employee.passwordSalt, employee.passwordHash);
}

export async function startSession(employeeId: string) {
  const store = await cookies();
  store.set(COOKIE_NAME, createSessionToken(employeeId), {
    httpOnly: true,
    sameSite: 'lax',
    path: '/',
    maxAge: SESSION_TTL_SECONDS,
    secure: process.env.NODE_ENV === 'production',
  });
}

export async function endSession() {
  const store = await cookies();
  store.delete(COOKIE_NAME);
}

export async function getCurrentUser(): Promise<Employee | null> {
  const store = await cookies();
  const employeeId = readSessionToken(store.get(COOKIE_NAME)?.value);
  if (!employeeId) return null;
  const db = await readDb();
  return db.employees.find((employee) => employee.id === employeeId) ?? null;
}

export async function requireUser(): Promise<Employee> {
  const user = await getCurrentUser();
  if (!user) redirect('/login');
  return user;
}

export interface PublicEmployee {
  id: string;
  name: string;
  email: string;
  role: Employee['role'];
}

export function toPublicUser(employee: Employee): PublicEmployee {
  return { id: employee.id, name: employee.name, email: employee.email, role: employee.role };
}
