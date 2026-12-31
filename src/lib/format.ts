import type { AppointmentStatus, ClientSource, ClientStatus, DocStatus } from './types';

export function formatMoney(amount: number, currency = 'RUB') {
  return new Intl.NumberFormat('ru-RU', {
    style: 'currency',
    currency,
    maximumFractionDigits: 0,
  }).format(amount);
}

export function formatMoneyShort(amount: number) {
  if (Math.abs(amount) >= 100000) return `${Math.round(amount / 1000)} тыс. ₽`;
  return new Intl.NumberFormat('ru-RU', { maximumFractionDigits: 0 }).format(amount) + ' ₽';
}

export function formatDate(iso: string) {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '—';
  return new Intl.DateTimeFormat('ru-RU', { day: '2-digit', month: '2-digit', year: 'numeric' }).format(date);
}

export function formatDayMonth(iso: string) {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '—';
  return new Intl.DateTimeFormat('ru-RU', { day: 'numeric', month: 'short' }).format(date).replace('.', '');
}

export function formatDateTime(iso: string) {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '—';
  return new Intl.DateTimeFormat('ru-RU', {
    day: '2-digit',
    month: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);
}

export function formatTime(iso: string) {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '—';
  return new Intl.DateTimeFormat('ru-RU', { hour: '2-digit', minute: '2-digit' }).format(date);
}

export function formatWeekday(iso: string) {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '—';
  return new Intl.DateTimeFormat('ru-RU', { weekday: 'short' }).format(date);
}

export function monthKey(iso: string) {
  const date = new Date(iso);
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
}

export function startOfDay(date: Date | string = new Date()) {
  const value = new Date(date);
  value.setHours(0, 0, 0, 0);
  return value;
}

export function addDays(date: Date | string, days: number) {
  const value = new Date(date);
  value.setDate(value.getDate() + days);
  return value;
}

export function isSameDay(a: Date | string, b: Date | string) {
  const first = new Date(a);
  const second = new Date(b);
  return (
    first.getFullYear() === second.getFullYear() &&
    first.getMonth() === second.getMonth() &&
    first.getDate() === second.getDate()
  );
}

export function daysSince(iso: string) {
  return Math.floor((Date.now() - new Date(iso).getTime()) / 86400000);
}

export function relativeDay(iso: string) {
  const days = Math.floor((startOfDay(iso).getTime() - startOfDay().getTime()) / 86400000);
  if (days === 0) return 'сегодня';
  if (days === 1) return 'завтра';
  if (days === -1) return 'вчера';
  if (days > 1 && days <= 6) return `через ${days} ${plural(days, 'день', 'дня', 'дней')}`;
  if (days < -1) return `${Math.abs(days)} ${plural(Math.abs(days), 'день', 'дня', 'дней')} назад`;
  return formatDayMonth(iso);
}

export function plural(count: number, one: string, few: string, many: string) {
  const mod100 = Math.abs(count) % 100;
  const mod10 = Math.abs(count) % 10;
  if (mod100 >= 11 && mod100 <= 14) return many;
  if (mod10 === 1) return one;
  if (mod10 >= 2 && mod10 <= 4) return few;
  return many;
}

export function initials(name: string) {
  return name
    .trim()
    .split(/\s+/)
    .map((part) => part.charAt(0))
    .slice(0, 2)
    .join('')
    .toUpperCase();
}

/** Deterministic gradient per person, so avatars stay stable between renders. */
export function avatarGradient(seed: string) {
  let hash = 0;
  for (let index = 0; index < seed.length; index += 1) {
    hash = (hash * 31 + seed.charCodeAt(index)) % 360;
  }
  const second = (hash + 58) % 360;
  return `linear-gradient(135deg, hsl(${hash} 85% 62%), hsl(${second} 85% 55%))`;
}

export function ageFromBirthDate(birthDate: string) {
  if (!birthDate) return null;
  const date = new Date(birthDate);
  if (Number.isNaN(date.getTime())) return null;
  const now = new Date();
  let age = now.getFullYear() - date.getFullYear();
  const beforeBirthday =
    now.getMonth() < date.getMonth() || (now.getMonth() === date.getMonth() && now.getDate() < date.getDate());
  if (beforeBirthday) age -= 1;
  return age;
}

export function daysUntilBirthday(birthDate: string) {
  if (!birthDate) return null;
  const date = new Date(birthDate);
  if (Number.isNaN(date.getTime())) return null;
  const today = startOfDay();
  const next = new Date(today.getFullYear(), date.getMonth(), date.getDate());
  if (next < today) next.setFullYear(today.getFullYear() + 1);
  return Math.round((next.getTime() - today.getTime()) / 86400000);
}

/** Next birthday as ISO date, so cards can sort by it. */
export function nextBirthday(birthDate: string) {
  if (!birthDate) return '';
  const date = new Date(birthDate);
  if (Number.isNaN(date.getTime())) return '';
  const today = startOfDay();
  const next = new Date(today.getFullYear(), date.getMonth(), date.getDate());
  if (next < today) next.setFullYear(today.getFullYear() + 1);
  return next.toISOString();
}

export function birthdayLabel(birthDate: string) {
  if (!birthDate) return '';
  const date = new Date(birthDate);
  if (Number.isNaN(date.getTime())) return '';
  return new Intl.DateTimeFormat('ru-RU', { day: 'numeric', month: 'long' }).format(date);
}

export const CLIENT_STATUS_LABELS: Record<ClientStatus, string> = {
  active: 'В работе',
  lead: 'Новый',
  paused: 'Пауза',
};

export const CLIENT_STATUS_ORDER: ClientStatus[] = ['active', 'lead', 'paused'];

export const CLIENT_SOURCE_LABELS: Record<ClientSource, string> = {
  recommendation: 'Рекомендация',
  instagram: 'Instagram',
  site: 'Сайт',
  avito: 'Авито',
  repeat: 'Повторное обращение',
  other: 'Другое',
};

export const APPOINTMENT_STATUS_LABELS: Record<AppointmentStatus, string> = {
  planned: 'Запланирована',
  done: 'Проведена',
  no_show: 'Не пришёл',
  cancelled: 'Отменена',
};

export const DOC_STATUS_LABELS: Record<DocStatus, string> = {
  draft: 'Черновик',
  sent: 'Отправлен',
  signed: 'Подписан',
  paid: 'Оплачен',
};

export const DOC_STATUS_ORDER: DocStatus[] = ['draft', 'sent', 'signed', 'paid'];

const UNITS = [
  '',
  'один',
  'два',
  'три',
  'четыре',
  'пять',
  'шесть',
  'семь',
  'восемь',
  'девять',
  'десять',
  'одиннадцать',
  'двенадцать',
  'тринадцать',
  'четырнадцать',
  'пятнадцать',
  'шестнадцать',
  'семнадцать',
  'восемнадцать',
  'девятнадцать',
];

const TENS = ['', '', 'двадцать', 'тридцать', 'сорок', 'пятьдесят', 'шестьдесят', 'семьдесят', 'восемьдесят', 'девяносто'];
const HUNDREDS = ['', 'сто', 'двести', 'триста', 'четыреста', 'пятьсот', 'шестьсот', 'семьсот', 'восемьсот', 'девятьсот'];

function tripletToWords(value: number, feminine: boolean) {
  const words: string[] = [];
  const hundreds = Math.floor(value / 100);
  const rest = value % 100;
  if (hundreds) words.push(HUNDREDS[hundreds]);
  if (rest < 20) {
    if (rest) {
      let word = UNITS[rest];
      if (feminine && rest === 1) word = 'одна';
      if (feminine && rest === 2) word = 'две';
      words.push(word);
    }
  } else {
    words.push(TENS[Math.floor(rest / 10)]);
    const unit = rest % 10;
    if (unit) {
      let word = UNITS[unit];
      if (feminine && unit === 1) word = 'одна';
      if (feminine && unit === 2) word = 'две';
      words.push(word);
    }
  }
  return words.join(' ');
}

export function rublesInWords(amount: number) {
  const rounded = Math.round(amount * 100) / 100;
  const rubles = Math.floor(rounded);
  const kopecks = Math.round((rounded - rubles) * 100);

  const groups: { value: number; one: string; few: string; many: string; feminine: boolean }[] = [
    { value: Math.floor(rubles / 1_000_000) % 1000, one: 'миллион', few: 'миллиона', many: 'миллионов', feminine: false },
    { value: Math.floor(rubles / 1000) % 1000, one: 'тысяча', few: 'тысячи', many: 'тысяч', feminine: true },
    { value: rubles % 1000, one: 'рубль', few: 'рубля', many: 'рублей', feminine: false },
  ];

  const parts: string[] = [];
  for (const group of groups) {
    if (group.value === 0) continue;
    parts.push(`${tripletToWords(group.value, group.feminine)} ${plural(group.value, group.one, group.few, group.many)}`);
  }
  const rublesText = parts.length ? parts.join(' ') : 'ноль рублей';
  const sentence = `${rublesText} ${String(kopecks).padStart(2, '0')} ${plural(kopecks, 'копейка', 'копейки', 'копеек')}`;
  return sentence.charAt(0).toUpperCase() + sentence.slice(1);
}
