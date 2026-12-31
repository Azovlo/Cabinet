import { z } from 'zod';

const optionalText = z.string().trim().optional().default('');

export const clientInputSchema = z.object({
  name: z.string().trim().min(2, 'Укажите имя клиента'),
  phone: z.string().trim().min(5, 'Укажите телефон'),
  email: z
    .string()
    .trim()
    .optional()
    .default('')
    .refine((value) => !value || /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(value), 'Некорректный email'),
  telegram: optionalText,
  birthDate: optionalText,
  source: z
    .enum(['recommendation', 'instagram', 'site', 'avito', 'repeat', 'other'])
    .default('other'),
  tags: optionalText,
  status: z.enum(['active', 'lead', 'paused']),
  note: optionalText,
  whatsappOptOut: z.boolean().optional().default(false),
  ownerId: z.string().optional(),
});

export type ClientInput = z.infer<typeof clientInputSchema>;

export const appointmentInputSchema = z.object({
  clientId: z.string().min(1, 'Выберите клиента'),
  serviceId: z.string().min(1, 'Выберите услугу'),
  startsAt: z.string().min(1, 'Укажите дату и время'),
  price: z.coerce.number().min(0, 'Сумма не может быть отрицательной'),
  note: optionalText,
});

export type AppointmentInput = z.infer<typeof appointmentInputSchema>;

export const taskInputSchema = z.object({
  clientId: optionalText,
  title: z.string().trim().min(2, 'Напишите, что нужно сделать'),
  dueAt: z.string().min(1, 'Укажите срок'),
});

export type TaskInput = z.infer<typeof taskInputSchema>;

export const documentInputSchema = z.object({
  clientId: z.string().min(1, 'Выберите клиента'),
  template: z.enum(['contract', 'invoice', 'act', 'consent', 'proposal']),
  title: z.string().trim().min(3, 'Укажите название документа'),
  amount: z.coerce.number().min(0, 'Сумма не может быть отрицательной'),
  dueDate: z.string().min(1, 'Укажите срок'),
  notes: optionalText,
});

export type DocumentInput = z.infer<typeof documentInputSchema>;

const nineDigits = /^\d{9}$/;
const twentyDigits = /^\d{20}$/;

export const companySchema = z.object({
  name: z.string().trim().min(1, 'Укажите название'),
  legalName: z.string().trim().min(2, 'Укажите имя или название ИП'),
  inn: z
    .string()
    .trim()
    .min(10, 'ИНН — 10 или 12 цифр')
    .refine((value) => /^\d{10}(\d{2})?$/.test(value), 'ИНН — 10 или 12 цифр'),
  kpp: z
    .string()
    .trim()
    .optional()
    .default('')
    .refine((value) => !value || nineDigits.test(value), 'КПП — 9 цифр или пусто'),
  address: z.string().trim().min(5, 'Укажите адрес'),
  bankName: optionalText,
  bik: z
    .string()
    .trim()
    .optional()
    .default('')
    .refine((value) => !value || nineDigits.test(value), 'БИК — 9 цифр или пусто'),
  account: z
    .string()
    .trim()
    .optional()
    .default('')
    .refine((value) => !value || twentyDigits.test(value), 'Расчётный счёт — 20 цифр или пусто'),
  corrAccount: z
    .string()
    .trim()
    .optional()
    .default('')
    .refine((value) => !value || twentyDigits.test(value), 'Корр. счёт — 20 цифр или пусто'),
  phone: z.string().trim().min(5, 'Укажите телефон'),
  email: z.string().trim().email('Некорректный email'),
  site: optionalText,
  signer: z.string().trim().min(3, 'Укажите имя подписанта'),
  signerTitle: optionalText,
});

export type CompanyInput = z.infer<typeof companySchema>;

export type ActionState = { ok: boolean; error?: string };

export function firstError(error: z.ZodError): string {
  return error.issues[0]?.message ?? 'Проверьте заполнение полей';
}
