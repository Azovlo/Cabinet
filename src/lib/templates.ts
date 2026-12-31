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
    label: 'Договор оказания услуг',
    description: 'Рамочный договор с приложением: предмет, сроки, стоимость, порядок оплаты.',
    prefix: 'ДГ',
    defaultAmount: 300000,
  },
  {
    id: 'invoice',
    label: 'Счёт на оплату',
    description: 'Счёт с суммой прописью и банковскими реквизитами вашей компании.',
    prefix: 'СЧ',
    defaultAmount: 150000,
  },
  {
    id: 'proposal',
    label: 'Коммерческое предложение',
    description: 'КП под задачи клиента: состав работ, сроки, стоимость.',
    prefix: 'КП',
    defaultAmount: 200000,
  },
  {
    id: 'act',
    label: 'Акт выполненных работ',
    description: 'Закрывающий документ по договору с перечнем оказанных услуг.',
    prefix: 'АК',
    defaultAmount: 150000,
  },
  {
    id: 'nda',
    label: 'Соглашение о конфиденциальности',
    description: 'NDA перед передачей клиентских данных и доступов.',
    prefix: 'НДА',
    defaultAmount: 0,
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
    `ИНН ${company.inn} / КПП ${company.kpp}`,
    `Тел.: ${company.phone} · ${company.email} · ${company.site}`,
  ].join('\n');
}

function bankDetails(company: Company) {
  return [
    `Получатель: ${company.legalName}`,
    `ИНН ${company.inn} КПП ${company.kpp}`,
    `Р/с ${company.account} в ${company.bankName}`,
    `БИК ${company.bik}, к/с ${company.corrAccount}`,
  ].join('\n');
}

function signature(company: Company) {
  return `${company.signerTitle}\n${company.legalName} ____________________ / ${company.signer} /`;
}

function clientRequisites(client: Client) {
  return [
    client.name,
    client.inn ? `ИНН ${client.inn}` : 'ИНН: уточняется',
    client.address || 'Адрес: уточняется',
    `Контактное лицо: ${client.contact}, ${client.email}, ${client.phone}`,
  ].join('\n');
}

export function renderTemplate(input: RenderInput): string {
  const { template, client, company, amount, number, date, dueDate, notes } = input;
  const amountText = formatMoney(amount, 'RUB');
  const due = formatDate(dueDate);
  const issued = formatDate(date);
  const scope = client.bio || `Оказание услуг по запросу ${client.contact}.`;
  const extra = notes?.trim() ? `\nДополнительные условия: ${notes.trim()}\n` : '';

  const common = `\n\n---\n${letterhead(company)}`;

  if (template === 'invoice') {
    return [
      letterhead(company),
      '',
      `СЧЁТ НА ОПЛАТУ № ${number} от ${issued}`,
      '',
      `Поставщик: ${company.legalName}`,
      `Покупатель: ${client.name}`,
      client.inn ? `ИНН покупателя: ${client.inn}` : 'ИНН покупателя: уточняется',
      '',
      'Назначение платежа: услуги по внедрению и сопровождению CRM-системы.',
      '',
      `Сумма к оплате: ${amountText}`,
      `Сумма прописью: ${rublesInWords(amount)}`,
      `Оплатить до: ${due}`,
      '',
      'Банковские реквизиты:',
      bankDetails(company),
      extra,
      '',
      signature(company),
      '',
      'Счёт действителен в течение 10 банковских дней. Услуги оказываются на условиях договора.',
      'Электронная подпись оформляется через сервис ЭДО, подпись от руки на этом документе не воспроизводится.',
    ].join('\n');
  }

  if (template === 'proposal') {
    return [
      letterhead(company),
      '',
      `КОММЕРЧЕСКОЕ ПРЕДЛОЖЕНИЕ № ${number} от ${issued}`,
      `Для: ${client.name} (${client.contact})`,
      '',
      '1. Задача клиента',
      scope,
      '',
      '2. Состав работ',
      '- аудит текущих процессов работы с клиентами;',
      '- настройка справочников, ролей и прав доступа;',
      '- перенос базы клиентов и документов;',
      '- обучение сотрудников (2 сессии по 2 часа);',
      '- сопровождение в течение 30 дней после запуска.',
      '',
      '3. Сроки',
      `Старт — в течение 5 рабочих дней после оплаты. Срок сдачи — до ${due}.`,
      '',
      '4. Стоимость',
      `${amountText}, НДС не облагается (УСН).`,
      `Сумма прописью: ${rublesInWords(amount)}`,
      'Порядок оплаты: 50% предоплата, 50% после подписания акта.',
      extra,
      '',
      '5. Контакты',
      `${company.signerTitle} ${company.signer}, тел. ${company.phone}, ${company.email}`,
      common,
    ].join('\n');
  }

  if (template === 'act') {
    return [
      letterhead(company),
      '',
      `АКТ ВЫПОЛНЕННЫХ РАБОТ № ${number} от ${issued}`,
      '',
      `Исполнитель: ${company.legalName}`,
      `Заказчик: ${client.name}`,
      '',
      '1. Перечень оказанных услуг',
      '- настройка CRM под процессы заказчика;',
      '- перенос данных клиентов и документов;',
      '- обучение сотрудников;',
      '- сопровождение в первый месяц эксплуатации.',
      '',
      '2. Результат',
      scope,
      '',
      `3. Стоимость оказанных услуг: ${amountText}`,
      `Сумма прописью: ${rublesInWords(amount)}`,
      extra,
      '',
      'Услуги оказаны в полном объёме, замечаний нет.',
      '',
      'Исполнитель: ____________________ / ' + company.signer + ' /',
      'Заказчик: ____________________ / ' + client.contact + ' /',
      common,
    ].join('\n');
  }

  if (template === 'nda') {
    return [
      letterhead(company),
      '',
      `СОГЛАШЕНИЕ О КОНФИДЕНЦИАЛЬНОСТИ № ${number} от ${issued}`,
      '',
      `Сторона 1: ${company.legalName}, в лице ${company.signerTitle} ${company.signer}`,
      `Сторона 2: ${client.name}, в лице ${client.contact}`,
      '',
      '1. Предмет',
      'Стороны обмениваются информацией, необходимой для оценки и выполнения проекта по внедрению и сопровождению CRM-системы.',
      '',
      '2. Конфиденциальная информация',
      'Данные о клиентах, коммерческих условиях, внутренних процессах, учётных записях сотрудников и технических доступах.',
      '',
      '3. Обязательства сторон',
      '- не раскрывать информацию третьим лицам без письменного согласия;',
      '- использовать информацию только для целей проекта;',
      '- ограничить доступ сотрудников, которым он необходим для работы.',
      '',
      '4. Срок действия',
      `Соглашение действует с ${issued} и сохраняет силу 3 года после прекращения работ.`,
      extra,
      'Исключение: сведения, доступные публично, и данные, раскрытые по законному требованию госорганов.',
      '',
      signature(company),
      '',
      clientRequisites(client),
      common,
    ].join('\n');
  }

  return [
    letterhead(company),
    '',
    `ДОГОВОР ВОЗМЕЗДНОГО ОКАЗАНИЯ УСЛУГ № ${number} от ${issued}`,
    '',
    `Исполнитель: ${company.legalName}`,
    company.address,
    `ИНН ${company.inn}, КПП ${company.kpp}`,
    '',
    `Заказчик: ${client.name}`,
    client.address || 'Адрес: уточняется',
    client.inn ? `ИНН ${client.inn}` : 'ИНН: уточняется',
    '',
    '1. Предмет договора',
    'Исполнитель оказывает услуги по внедрению и сопровождению CRM-системы, а Заказчик принимает и оплачивает их.',
    '',
    '2. Состав услуг',
    scope,
    '',
    '3. Сроки',
    `Услуги оказываются с ${issued} по ${due}. Этапы согласуются в приложениях к договору.`,
    '',
    '4. Стоимость и порядок оплаты',
    `Стоимость услуг составляет ${amountText} (${rublesInWords(amount)}).`,
    'Оплата производится по счёту Исполнителя в течение 5 рабочих дней с даты его выставления.',
    '',
    '5. Ответственность сторон',
    'За просрочку оплаты Заказчик уплачивает пеню 0,1% от просроченной суммы за каждый день просрочки.',
    '',
    '6. Срок действия',
    'Договор вступает в силу с даты подписания и действует до полного исполнения обязательств сторонами.',
    extra,
    `7. Реквизиты сторон\n\n${bankDetails(company)}\n\n${clientRequisites(client)}`,
    '',
    signature(company),
    '',
    'Заказчик ____________________ / ' + client.contact + ' /',
    common,
  ].join('\n');
}
