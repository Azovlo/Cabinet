import { z } from 'zod';

export const clientInputSchema = z.object({
  name: z.string().trim().min(2, 'Укажите название клиента'),
  contact: z.string().trim().min(2, 'Укажите контактное лицо'),
  email: z.string().trim().email('Некорректный email'),
  phone: z.string().trim().min(5, 'Укажите телефон'),
  website: z.string().trim().optional().default(''),
  inn: z
    .string()
    .trim()
    .optional()
    .default('')
    .refine((value) => !value || /^\d{10}(\d{2})?$/.test(value), 'ИНН — 10 или 12 цифр'),
  address: z.string().trim().optional().default(''),
  status: z.enum(['active', 'lead', 'inactive']),
  bio: z.string().trim().optional().default(''),
  ownerId: z.string().optional(),
});

export type ClientInput = z.infer<typeof clientInputSchema>;

export const documentInputSchema = z.object({
  clientId: z.string().min(1, 'Выберите клиента'),
  template: z.enum(['contract', 'invoice', 'proposal', 'act', 'nda']),
  title: z.string().trim().min(3, 'Укажите название документа'),
  amount: z.coerce.number().min(0, 'Сумма не может быть отрицательной'),
  dueDate: z.string().min(1, 'Укажите срок'),
  notes: z.string().trim().optional().default(''),
});

export type DocumentInput = z.infer<typeof documentInputSchema>;

export const companySchema = z.object({
  name: z.string().trim().min(1),
  legalName: z.string().trim().min(2),
  inn: z.string().trim().regex(/^\d{10}(\d{2})?$/, 'ИНН — 10 или 12 цифр'),
  kpp: z.string().trim().regex(/^\d{9}$/, 'КПП — 9 цифр'),
  address: z.string().trim().min(5),
  bankName: z.string().trim().min(2),
  bik: z.string().trim().regex(/^\d{9}$/, 'БИК — 9 цифр'),
  account: z.string().trim().regex(/^\d{20}$/, 'Расчётный счёт — 20 цифр'),
  corrAccount: z.string().trim().regex(/^\d{20}$/, 'Корр. счёт — 20 цифр'),
  phone: z.string().trim().min(5),
  email: z.string().trim().email(),
  site: z.string().trim().min(3),
  signer: z.string().trim().min(3),
  signerTitle: z.string().trim().min(3),
});

export type CompanyInput = z.infer<typeof companySchema>;

export type ActionState = { ok: boolean; error?: string };

export function firstError(error: z.ZodError): string {
  return error.issues[0]?.message ?? 'Проверьте заполнение полей';
}
