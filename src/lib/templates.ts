import { formatDate, formatMoney, rublesInWords } from './format';
import type { Client, Company, TemplateId } from './types';

export interface TemplateMeta {
  id: TemplateId;
  label: string;
  description: string;
  prefix: string;
  defaultAmount: number;
}

export const TEMPLATES: TemplateMeta[] = [
  {
    id: 'contract',
    label: 'Договор с клиентом',
    description: 'Договор оказания услуг с частным лицом: предмет, стоимость, переносы и отмены.',
    prefix: 'ДГ',
    defaultAmount: 5000,
  },
  {
    id: 'invoice',
    label: 'Счёт на оплату',
    description: 'Счёт с суммой прописью и вашими реквизитами — для оплаты по ссылке или в банке.',
    prefix: 'СЧ',
    defaultAmount: 5000,
  },
  {
    id: 'act',
    label: 'Акт оказанных услуг',
    description: 'Закрывающий документ: что провели, когда и на какую сумму.',
    prefix: 'АК',
    defaultAmount: 5000,
  },
  {
    id: 'consent',
    label: 'Согласие на обработку данных',
    description: 'Согласие по 152-ФЗ: какие данные вы храните, зачем и как их отозвать.',
    prefix: 'СГ',
    defaultAmount: 0,
  },
  {
    id: 'proposal',
    label: 'Предложение пакета',
    description: 'Предложение пакета встреч с ценой за сессию и выгодой по сравнению с разовыми.',
    prefix: 'КП',
    defaultAmount: 22000,
  },
];

export function getTemplate(id: string): TemplateMeta {
  return TEMPLATES.find((template) => template.id === id) ?? TEMPLATES[0];
}

export interface RenderInput {
  template: TemplateId;
  client: Client;
  company: Company;
  amount: number;
  number: string;
  date: string;
  dueDate: string;
  notes?: string;
}

function letterhead(company: Company) {
  return [
    company.legalName,
    company.address,
    `ИНН ${company.inn}${company.kpp ? ` / КПП ${company.kpp}` : ''}`,
    `Тел.: ${company.phone} · ${company.email}${company.site ? ` · ${company.site}` : ''}`,
  ].join('\n');
}

function bankDetails(company: Company) {
  if (!company.account) {
    return `Получатель: ${company.legalName}\nИНН ${company.inn}\nРеквизиты для оплаты: по запросу (${company.phone})`;
  }
  return [
    `Получатель: ${company.legalName}`,
    `ИНН ${company.inn}${company.kpp ? ` КПП ${company.kpp}` : ''}`,
    `Р/с ${company.account}${company.bankName ? ` в ${company.bankName}` : ''}`,
    company.bik ? `БИК ${company.bik}${company.corrAccount ? `, к/с ${company.corrAccount}` : ''}` : '',
  ]
    .filter(Boolean)
    .join('\n');
}

function signature(company: Company) {
  return `${company.signerTitle || 'Исполнитель'}\n${company.legalName} ____________________ / ${company.signer} /`;
}

function clientLine(client: Client) {
  const parts = [client.name, client.phone, client.email].filter(Boolean);
  return parts.join(', ');
}

export function renderTemplate(input: RenderInput): string {
  const { template, client, company, amount, number, date, dueDate, notes } = input;
  const amountText = formatMoney(amount, 'RUB');
  const due = formatDate(dueDate);
  const issued = formatDate(date);
  const scope = client.note || `Работа с клиентом ${client.name} в рамках согласованного запроса.`;
  const extra = notes?.trim() ? `\nДополнительные условия: ${notes.trim()}\n` : '';

  if (template === 'invoice') {
    return [
      letterhead(company),
      '',
      `СЧЁТ НА ОПЛАТУ № ${number} от ${issued}`,
      '',
      `Исполнитель: ${company.legalName}, ИНН ${company.inn}`,
      `Плательщик: ${clientLine(client)}`,
      '',
      `Назначение платежа: ${scope}`,
      '',
      `Сумма к оплате: ${amountText}`,
      `Сумма прописью: ${rublesInWords(amount)}`,
      `Оплатить до: ${due}`,
      '',
      'Реквизиты для оплаты:',
      bankDetails(company),
      extra,
      '',
      signature(company),
      '',
      'Счёт действителен 5 календарных дней. Оплата подтверждает согласие с условиями оказания услуг.',
    ].join('\n');
  }

  if (template === 'proposal') {
    const perSession = Math.round(amount / 5);
    return [
      letterhead(company),
      '',
      `ПРЕДЛОЖЕНИЕ ПАКЕТА ВСТРЕЧ № ${number} от ${issued}`,
      `Для: ${client.name}`,
      '',
      '1. Запрос',
      scope,
      '',
      '2. Что входит',
      '- 5 встреч по 60 минут;',
      '- материалы и заметки после каждой встречи;',
      '- поддержка в мессенджере между встречами.',
      '',
      '3. Стоимость',
      `Пакет: ${amountText} (${rublesInWords(amount)}).`,
      `Цена одной встречи в пакете: ${formatMoney(perSession, 'RUB')} вместо ${formatMoney(Math.round(perSession * 1.2), 'RUB')} разово.`,
      `Предложение действует до ${due}.`,
      'Оплата частями: 50% при старте, 50% после третьей встречи.',
      extra,
      '',
      '4. Контакты',
      `${company.signerTitle || 'Специалист'} ${company.signer}, тел. ${company.phone}, ${company.email}`,
    ].join('\n');
  }

  if (template === 'act') {
    return [
      letterhead(company),
      '',
      `АКТ ОКАЗАННЫХ УСЛУГ № ${number} от ${issued}`,
      '',
      `Исполнитель: ${company.legalName}`,
      `Заказчик: ${clientLine(client)}`,
      '',
      '1. Перечень оказанных услуг',
      '- консультационная встреча согласно договору;',
      '- подготовка материалов по итогам встречи.',
      '',
      '2. Содержание работы',
      scope,
      '',
      `3. Стоимость оказанных услуг: ${amountText}`,
      `Сумма прописью: ${rublesInWords(amount)}`,
      extra,
      '',
      'Услуги оказаны в полном объёме, претензий нет.',
      '',
      'Исполнитель: ____________________ / ' + company.signer + ' /',
      'Заказчик: ____________________ / ' + client.name + ' /',
    ].join('\n');
  }

  if (template === 'consent') {
    return [
      `СОГЛАСИЕ НА ОБРАБОТКУ ПЕРСОНАЛЬНЫХ ДАННЫХ № ${number}`,
      '',
      `Я, ${client.name}, ${client.birthDate ? `дата рождения ${formatDate(client.birthDate)}, ` : ''}телефон ${client.phone}${client.email ? `, email ${client.email}` : ''},`,
      `даю согласие ${company.legalName} (ИНН ${company.inn}, ${company.address}) на обработку моих персональных данных.`,
      '',
      '1. Перечень данных',
      'Фамилия и имя, телефон, email, дата рождения, содержание обращений и встреч, записи специалиста по итогам консультаций.',
      '',
      '2. Цели обработки',
      'Оказание услуг, ведение расписания и напоминаний, подготовка документов (договор, счёт, акт), обратная связь по запросу клиента.',
      '',
      '3. Действия с данными',
      'Сбор, запись, хранение, уточнение, использование и удаление. Данные не передаются третьим лицам, кроме случаев, предусмотренных законом.',
      '',
      '4. Срок действия и отзыв',
      `Согласие действует с ${issued} до его отзыва. Отзыв — письмом на ${company.email} или через специалиста, после чего данные удаляются в течение 30 дней.`,
      '',
      extra,
      `Дата: ${issued}`,
      `${client.name} ____________________ / ${client.name} /`,
      '',
      letterhead(company),
    ].join('\n');
  }

  return [
    letterhead(company),
    '',
    `ДОГОВОР ОКАЗАНИЯ УСЛУГ № ${number} от ${issued}`,
    '',
    `Исполнитель: ${company.legalName}, ИНН ${company.inn}, ${company.address}`,
    `Заказчик: ${clientLine(client)}`,
    '',
    '1. Предмет договора',
    'Исполнитель оказывает консультационные услуги, Заказчик принимает их и оплачивает.',
    '',
    '2. Содержание услуг',
    scope,
    '',
    '3. Сроки',
    `Услуги оказываются с ${issued} по ${due}. Дата каждой встречи согласуется отдельно.`,
    '',
    '4. Стоимость и оплата',
    `Стоимость услуг — ${amountText} (${rublesInWords(amount)}).`,
    'Оплата производится до начала встречи: переводом по реквизитам или по счёту.',
    '',
    '5. Перенос и отмена',
    'Встреча переносится без потери оплаты не позднее чем за 24 часа. При отмене позже или неявке услуга считается оказанной.',
    '',
    '6. Персональные данные',
    'Стороны обрабатывают данные друг друга только для исполнения договора, на основании отдельного согласия Заказчика.',
    extra,
    `7. Реквизиты сторон\n\n${bankDetails(company)}\n\nЗаказчик: ${clientLine(client)}`,
    '',
    signature(company),
    '',
    'Заказчик ____________________ / ' + client.name + ' /',
  ].join('\n');
}
