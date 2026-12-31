import type { BroadcastAudience, BroadcastRecipient, Client } from './types';

/** Pure WhatsApp helpers shared by server actions and client components. */

export const MESSAGE_VARIABLES = [
  { key: '{{имя}}', label: 'Имя', example: 'Анна' },
  { key: '{{имя_полное}}', label: 'Имя и фамилия', example: 'Анна Ковалёва' },
  { key: '{{телефон}}', label: 'Телефон', example: '+7 (916) 204-55-31' },
  { key: '{{сегодня}}', label: 'Сегодняшняя дата', example: '31 декабря' },
] as const;

export const BROADCAST_PRESETS = [
  {
    id: 'reminder',
    label: 'Напоминание о встрече',
    text: 'Здравствуйте, {{имя}}! Напоминаю о нашей встрече. Если планы изменились — просто напишите, перенесём.',
  },
  {
    id: 'comeback',
    label: 'Возврат клиента',
    text: '{{имя}}, здравствуйте! Давно не виделись — как вы? Если хочется продолжить, у меня есть свободные окна на этой неделе.',
  },
  {
    id: 'birthday',
    label: 'День рождения',
    text: '{{имя}}, с днём рождения! Пусть год будет спокойным и тёплым. Рада быть рядом, когда понадобится.',
  },
  {
    id: 'package',
    label: 'Пакет встреч',
    text: '{{имя}}, здравствуйте! Собрала пакет из 5 встреч — выходит дешевле разовых. Прислать условия?',
  },
  {
    id: 'slot',
    label: 'Свободное окно',
    text: 'Здравствуйте, {{имя}}! Освободилось окно в четверг в 18:30. Если удобно — закрепим за вами.',
  },
  {
    id: 'reschedule',
    label: 'Перенос встречи',
    text: '{{имя}}, здравствуйте! Нужно перенести нашу встречу. Напишите, пожалуйста, какие дни вам подходят.',
  },
] as const;

export function firstName(name: string) {
  return name.trim().split(/\s+/)[0] ?? name;
}

/** Normalises RU numbers to `+7XXXXXXXXXX`; keeps other country codes as `+<digits>`. */
export function normalizePhone(raw: string): string {
  const digits = (raw ?? '').replace(/\D/g, '');
  if (!digits) return '';

  if (digits.length === 11 && digits.startsWith('8')) return `+7${digits.slice(1)}`;
  if (digits.length === 11 && digits.startsWith('7')) return `+${digits}`;
  if (digits.length === 10 && digits.startsWith('9')) return `+7${digits}`;
  if (digits.length >= 10 && digits.length <= 15) return `+${digits}`;
  return '';
}

export function phoneDigits(phone: string) {
  return (phone ?? '').replace(/\D/g, '');
}

export function isValidPhone(phone: string) {
  const digits = phoneDigits(phone);
  return digits.length >= 10 && digits.length <= 15;
}

export function formatPhone(phone: string) {
  const digits = phoneDigits(phone);
  if (digits.length === 11 && digits.startsWith('7')) {
    return `+7 (${digits.slice(1, 4)}) ${digits.slice(4, 7)}-${digits.slice(7, 9)}-${digits.slice(9, 11)}`;
  }
  return phone;
}

export function waLink(phone: string, text: string) {
  const digits = phoneDigits(normalizePhone(phone) || phone);
  const query = text ? `?text=${encodeURIComponent(text)}` : '';
  return `https://wa.me/${digits}${query}`;
}

const MONTHS = [
  'января',
  'февраля',
  'марта',
  'апреля',
  'мая',
  'июня',
  'июля',
  'августа',
  'сентября',
  'октября',
  'ноября',
  'декабря',
];

function todayLabel(now: Date) {
  return `${now.getDate()} ${MONTHS[now.getMonth()]}`;
}

export function renderMessage(
  template: string,
  client: Pick<Client, 'name' | 'phone'>,
  options: { now?: Date; signature?: string } = {}
) {
  const now = options.now ?? new Date();
  const body = (template ?? '')
    .replaceAll('{{имя_полное}}', client.name)
    .replaceAll('{{имя}}', firstName(client.name))
    .replaceAll('{{телефон}}', formatPhone(client.phone))
    .replaceAll('{{сегодня}}', todayLabel(now))
    .trim();

  const signature = (options.signature ?? '').trim();
  return signature ? `${body}\n\n${signature}` : body;
}

export type { BroadcastAudience };

export const EMPTY_AUDIENCE: BroadcastAudience = { statuses: [], tags: [], sources: [], clientIds: [] };

export function resolveAudience(clients: Client[], audience: BroadcastAudience): Client[] {
  const hasFilters =
    audience.statuses.length > 0 || audience.tags.length > 0 || audience.sources.length > 0;

  return clients.filter((client) => {
    if (audience.clientIds.length && !audience.clientIds.includes(client.id)) return false;
    if (!hasFilters) return audience.clientIds.length > 0;
    if (audience.statuses.length && !audience.statuses.includes(client.status)) return false;
    if (audience.sources.length && !audience.sources.includes(client.source)) return false;
    if (audience.tags.length && !audience.tags.some((tag) => client.tags.includes(tag))) return false;
    return true;
  });
}

export type RecipientSkipReason = 'no_phone' | 'opt_out' | 'duplicate' | '';

export interface PreparedRecipient {
  clientId: string;
  name: string;
  phone: string;
  text: string;
  status: 'pending' | 'skipped';
  skipReason: RecipientSkipReason;
}

export function prepareRecipients(
  clients: Client[],
  audience: BroadcastAudience,
  body: string,
  options: { signature?: string; now?: Date } = {}
): PreparedRecipient[] {
  const seen = new Set<string>();
  return resolveAudience(clients, audience).map((client) => {
    const phone = normalizePhone(client.phone);
    const text = renderMessage(body, client, options);

    if (client.whatsappOptOut) {
      return { clientId: client.id, name: client.name, phone, text, status: 'skipped', skipReason: 'opt_out' };
    }
    if (!isValidPhone(phone)) {
      return { clientId: client.id, name: client.name, phone, text, status: 'skipped', skipReason: 'no_phone' };
    }
    if (seen.has(phone)) {
      return { clientId: client.id, name: client.name, phone, text, status: 'skipped', skipReason: 'duplicate' };
    }
    seen.add(phone);
    return { clientId: client.id, name: client.name, phone, text, status: 'pending', skipReason: '' };
  });
}

export function audienceSummary(audience: BroadcastAudience) {
  const parts: string[] = [];
  if (audience.clientIds.length) parts.push(`выбрано вручную: ${audience.clientIds.length}`);
  if (audience.statuses.length) parts.push(`статусы: ${audience.statuses.length}`);
  if (audience.tags.length) parts.push(`теги: ${audience.tags.join(', ')}`);
  if (audience.sources.length) parts.push(`источники: ${audience.sources.length}`);
  return parts.join(' · ') || 'вся база';
}

export function isQuietHour(now: Date, from: number, to: number) {
  const hour = now.getHours();
  if (from === to) return false;
  return from < to ? hour >= from && hour < to : hour >= from || hour < to;
}

export interface BroadcastStats {
  total: number;
  pending: number;
  sent: number;
  failed: number;
  skipped: number;
}

export function statsOf(recipients: BroadcastRecipient[]): BroadcastStats {
  return {
    total: recipients.length,
    pending: recipients.filter((item) => item.status === 'pending').length,
    sent: recipients.filter((item) => item.status === 'sent').length,
    failed: recipients.filter((item) => item.status === 'failed').length,
    skipped: recipients.filter((item) => item.status === 'skipped').length,
  };
}
