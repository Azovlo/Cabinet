import type { ClientStatus, DocStatus } from './types';

export function formatMoney(amount: number, currency = 'RUB') {
  return new Intl.NumberFormat('ru-RU', {
    style: 'currency',
    currency,
    maximumFractionDigits: 2,
  }).format(amount);
}

export function formatDate(iso: string) {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '—';
  return new Intl.DateTimeFormat('ru-RU', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  }).format(date);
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

export function monthKey(iso: string) {
  const date = new Date(iso);
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
}

export const CLIENT_STATUS_LABELS: Record<ClientStatus, string> = {
  active: 'Активный',
  lead: 'Лид',
  inactive: 'Неактивный',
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

function plural(count: number, one: string, few: string, many: string) {
  const mod100 = count % 100;
  const mod10 = count % 10;
  if (mod100 >= 11 && mod100 <= 14) return many;
  if (mod10 === 1) return one;
  if (mod10 >= 2 && mod10 <= 4) return few;
  return many;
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
