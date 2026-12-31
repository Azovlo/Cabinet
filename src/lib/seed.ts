import { hashPassword } from './password';
import { renderTemplate } from './templates';
import type {
  Client,
  Company,
  DB,
  DocumentRecord,
  Employee,
  Interaction,
  Transaction,
} from './types';

export const DEMO_PASSWORD = 'demo1234';

const now = new Date();
const daysAgo = (days: number) => new Date(now.getTime() - days * 86400000).toISOString();

const company: Company = {
  name: 'КлиентДеск',
  legalName: 'ООО «КлиентДеск»',
  inn: '7712345678',
  kpp: '771201001',
  address: '127015, г. Москва, ул. Новодмитровская, д. 2, корп. 1, офис 412',
  bankName: 'АО «Т-Банк»',
  bik: '044525974',
  account: '40702810900000123456',
  corrAccount: '30101810145250000974',
  phone: '+7 (495) 120-30-40',
  email: 'hello@clientdesk.ai',
  site: 'clientdesk.ai',
  signer: 'Иванов Иван Иванович',
  signerTitle: 'Генеральный директор',
};

function employee(id: string, name: string, email: string, role: Employee['role']): Employee {
  const { salt, hash } = hashPassword(DEMO_PASSWORD);
  return { id, name, email, role, passwordHash: hash, passwordSalt: salt, createdAt: daysAgo(180) };
}

const clients: Client[] = [
  {
    id: 'cl_techno',
    name: 'ООО «ТехноСфера»',
    contact: 'Дмитрий Соколов',
    email: 'd.sokolov@technosfera.ru',
    phone: '+7 (495) 120-33-45',
    website: 'technosfera.ru',
    inn: '7701234567',
    address: '105064, г. Москва, ул. Земляной Вал, д. 9',
    status: 'active',
    bio: 'Интегратор промышленной автоматизации. Закупка лицензий и сопровождение внедрения CRM на 120 сотрудников.',
    ownerId: 'emp_alexey',
    createdAt: daysAgo(120),
    updatedAt: daysAgo(6),
  },
  {
    id: 'cl_sevweter',
    name: 'АО «Северный Ветер»',
    contact: 'Анна Ковалёва',
    email: 'a.kovaleva@sevwind.ru',
    phone: '+7 (812) 445-21-10',
    website: 'sevwind.ru',
    inn: '7802345678',
    address: '190000, г. Санкт-Петербург, наб. реки Мойки, д. 40',
    status: 'active',
    bio: 'Логистический оператор, 4 филиала. Нужна автоматизация клиентского сервиса и учёта заявок.',
    ownerId: 'emp_elena',
    createdAt: daysAgo(60),
    updatedAt: daysAgo(2),
  },
  {
    id: 'cl_garant',
    name: 'ООО «Гарант-Сервис»',
    contact: 'Илья Морозов',
    email: 'i.morozov@garant-service.ru',
    phone: '+7 (343) 210-77-08',
    website: 'garant-service.ru',
    inn: '6603456789',
    address: '620000, г. Екатеринбург, ул. Малышева, д. 51',
    status: 'lead',
    bio: 'Сервисная компания по обслуживанию инженерных сетей. Пришли по рекомендации, запросили коммерческое предложение.',
    ownerId: 'emp_dmitry',
    createdAt: daysAgo(12),
    updatedAt: daysAgo(1),
  },
  {
    id: 'cl_smirnova',
    name: 'ИП Смирнова О. В.',
    contact: 'Ольга Смирнова',
    email: 'o.smirnova@studio-olga.ru',
    phone: '+7 (903) 555-12-34',
    website: 'studio-olga.ru',
    inn: '770456789012',
    address: '115184, г. Москва, ул. Большая Татарская, д. 7',
    status: 'lead',
    bio: 'Дизайн-студия, 6 человек. Интересуется базовым тарифом и счётом на предоплату.',
    ownerId: 'emp_elena',
    createdAt: daysAgo(5),
    updatedAt: daysAgo(1),
  },
  {
    id: 'cl_mercury',
    name: 'ООО «Меркурий Логистик»',
    contact: 'Павел Егоров',
    email: 'p.egorov@mercury-log.ru',
    phone: '+7 (495) 780-45-12',
    website: 'mercury-log.ru',
    inn: '7705678901',
    address: '125190, г. Москва, Ленинградский пр-т, д. 80, корп. 17',
    status: 'active',
    bio: 'Международные перевозки. Договор на сопровождение с SLA 4 часа, оплата по счёту раз в квартал.',
    ownerId: 'emp_alexey',
    createdAt: daysAgo(210),
    updatedAt: daysAgo(9),
  },
  {
    id: 'cl_alfa',
    name: 'ООО «Альфа-Строй»',
    contact: 'Сергей Никитин',
    email: 's.nikitin@alfa-stroy.ru',
    phone: '+7 (861) 233-90-01',
    website: 'alfa-stroy.ru',
    inn: '2306789012',
    address: '350000, г. Краснодар, ул. Красная, д. 155',
    status: 'inactive',
    bio: 'Строительный подрядчик. Проект приостановлен до следующего сезона, продление договора под вопросом.',
    ownerId: 'emp_dmitry',
    createdAt: daysAgo(240),
    updatedAt: daysAgo(45),
  },
];

function doc(
  id: string,
  clientId: string,
  template: DocumentRecord['template'],
  title: string,
  number: string,
  status: DocumentRecord['status'],
  amount: number,
  createdDaysAgo: number,
  ownerId: string
): DocumentRecord {
  const client = clients.find((c) => c.id === clientId)!;
  const createdAt = daysAgo(createdDaysAgo);
  return {
    id,
    number,
    title,
    template,
    clientId,
    status,
    amount,
    currency: 'RUB',
    dueDate: daysAgo(createdDaysAgo - 14),
    content: renderTemplate({
      template,
      client,
      company,
      amount,
      number,
      date: createdAt,
      dueDate: daysAgo(createdDaysAgo - 14),
    }),
    createdById: ownerId,
    createdAt,
    updatedAt: createdAt,
  };
}

const documents: DocumentRecord[] = [
  doc('doc_1', 'cl_techno', 'contract', 'Договор на внедрение CRM', 'ДГ-2026-0001', 'signed', 480000, 115, 'emp_alexey'),
  doc('doc_2', 'cl_techno', 'invoice', 'Счёт за внедрение CRM', 'СЧ-2026-0001', 'paid', 480000, 110, 'emp_alexey'),
  doc('doc_3', 'cl_techno', 'act', 'Акт выполненных работ (1 этап)', 'АК-2026-0001', 'signed', 240000, 40, 'emp_alexey'),
  doc('doc_4', 'cl_sevweter', 'proposal', 'Коммерческое предложение: автоматизация заявок', 'КП-2026-0001', 'sent', 320000, 9, 'emp_elena'),
  doc('doc_5', 'cl_garant', 'proposal', 'Коммерческое предложение: базовый тариф', 'КП-2026-0002', 'draft', 150000, 4, 'emp_dmitry'),
  doc('doc_6', 'cl_smirnova', 'invoice', 'Счёт на предоплату', 'СЧ-2026-0002', 'paid', 60000, 3, 'emp_elena'),
  doc('doc_7', 'cl_mercury', 'contract', 'Договор сопровождения с SLA', 'ДГ-2026-0002', 'signed', 900000, 200, 'emp_alexey'),
  doc('doc_8', 'cl_mercury', 'invoice', 'Счёт за квартал сопровождения', 'СЧ-2026-0003', 'sent', 300000, 15, 'emp_alexey'),
  doc('doc_9', 'cl_alfa', 'nda', 'Соглашение о конфиденциальности', 'НДА-2026-0001', 'signed', 0, 230, 'emp_dmitry'),
  doc('doc_10', 'cl_sevweter', 'contract', 'Договор на внедрение (проект)', 'ДГ-2026-0003', 'sent', 320000, 2, 'emp_elena'),
];

const interactions: Interaction[] = [
  { id: 'int_1', clientId: 'cl_techno', kind: 'note', summary: 'Первичный звонок: 120 рабочих мест, интересует интеграция с 1С.', author: 'employee', employeeId: 'emp_alexey', createdAt: daysAgo(118) },
  { id: 'int_2', clientId: 'cl_techno', kind: 'message', summary: 'Добрый день! Отправили договор на согласование, посмотрите, пожалуйста, приложение №1.', author: 'employee', employeeId: 'emp_alexey', createdAt: daysAgo(112) },
  { id: 'int_3', clientId: 'cl_techno', kind: 'message', summary: 'Согласовали, подписываем. Второй этап планируем на следующий квартал.', author: 'client', employeeId: null, createdAt: daysAgo(110) },
  { id: 'int_4', clientId: 'cl_techno', kind: 'call', summary: 'Обсудили статус первого этапа, замечаний нет.', author: 'employee', employeeId: 'emp_alexey', createdAt: daysAgo(41) },
  { id: 'int_5', clientId: 'cl_sevweter', kind: 'meeting', summary: 'Демонстрация системы для отдела клиентского сервиса, 8 участников.', author: 'employee', employeeId: 'emp_elena', createdAt: daysAgo(11) },
  { id: 'int_6', clientId: 'cl_sevweter', kind: 'message', summary: 'Спасибо за демо! Ждём КП с учётом четырёх филиалов.', author: 'client', employeeId: null, createdAt: daysAgo(10) },
  { id: 'int_7', clientId: 'cl_garant', kind: 'email', summary: 'Запрос КП через сайт, приложили список из 35 объектов.', author: 'client', employeeId: null, createdAt: daysAgo(12) },
  { id: 'int_8', clientId: 'cl_garant', kind: 'note', summary: 'Считаем стоимость по базовому тарифу, черновик КП готов.', author: 'employee', employeeId: 'emp_dmitry', createdAt: daysAgo(4) },
  { id: 'int_9', clientId: 'cl_smirnova', kind: 'message', summary: 'Оплатили предоплату, ждём доступы к кабинету.', author: 'client', employeeId: null, createdAt: daysAgo(2) },
  { id: 'int_10', clientId: 'cl_mercury', kind: 'call', summary: 'Ежеквартальная встреча: продлеваем сопровождение, SLA оставляем прежним.', author: 'employee', employeeId: 'emp_alexey', createdAt: daysAgo(16) },
  { id: 'int_11', clientId: 'cl_mercury', kind: 'message', summary: 'Счёт получили, оплата уйдёт до конца недели.', author: 'client', employeeId: null, createdAt: daysAgo(14) },
  { id: 'int_12', clientId: 'cl_alfa', kind: 'note', summary: 'Проект на паузе, вернуться к обсуждению весной.', author: 'employee', employeeId: 'emp_dmitry', createdAt: daysAgo(46) },
];

const transactions: Transaction[] = [
  { id: 'txn_1', clientId: 'cl_techno', description: 'Оплата счёта СЧ-2026-0001', amount: 480000, currency: 'RUB', date: daysAgo(100), documentId: 'doc_2' },
  { id: 'txn_2', clientId: 'cl_smirnova', description: 'Оплата счёта СЧ-2026-0002', amount: 60000, currency: 'RUB', date: daysAgo(2), documentId: 'doc_6' },
  { id: 'txn_3', clientId: 'cl_mercury', description: 'Оплата за IV квартал', amount: 300000, currency: 'RUB', date: daysAgo(95), documentId: null },
  { id: 'txn_4', clientId: 'cl_mercury', description: 'Возврат за простой по SLA', amount: -15000, currency: 'RUB', date: daysAgo(60), documentId: null },
];

export function buildSeed(): DB {
  return {
    employees: [
      employee('emp_alexey', 'Алексей Смирнов', 'alexey.s@clientdesk.ai', 'admin'),
      employee('emp_elena', 'Елена Петрова', 'elena.p@clientdesk.ai', 'manager'),
      employee('emp_dmitry', 'Дмитрий Иванов', 'dmitry.i@clientdesk.ai', 'manager'),
    ],
    clients,
    documents,
    interactions,
    transactions,
    company,
    seededAt: new Date().toISOString(),
  };
}
