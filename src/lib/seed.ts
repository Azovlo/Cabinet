import { hashPassword } from './password';
import { renderTemplate } from './templates';
import type {
  Appointment,
  AppointmentStatus,
  Client,
  ClientSource,
  Company,
  DB,
  DocumentRecord,
  Employee,
  Interaction,
  Service,
  Broadcast,
  BroadcastRecipient,
  Task,
  Transaction,
  WhatsAppSettings,
} from './types';

export const DEMO_PASSWORD = 'demo1234';
export const DB_VERSION = 7;

const now = new Date();
const iso = (date: Date) => date.toISOString();
const daysAgo = (days: number) => iso(new Date(now.getTime() - days * 86400000));

function at(dayOffset: number, hour: number, minute = 0) {
  const date = new Date(now);
  date.setDate(date.getDate() + dayOffset);
  date.setHours(hour, minute, 0, 0);
  return iso(date);
}

function birthDate(month: number, day: number, year: number) {
  return `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

const company: Company = {
  name: 'Анна Соколова',
  legalName: 'Соколова Анна Викторовна (самозанятая)',
  inn: '770512345678',
  kpp: '',
  address: '125009, г. Москва, ул. Тверская, д. 12, кв. 4',
  bankName: '',
  bik: '',
  account: '',
  corrAccount: '',
  phone: '+7 (925) 340-18-22',
  email: 'anna@sokolova.help',
  site: 'sokolova.help',
  signer: 'Соколова А. В.',
  signerTitle: 'Специалист',
};

function employee(id: string, name: string, email: string, role: Employee['role']): Employee {
  const { salt, hash } = hashPassword(DEMO_PASSWORD);
  return { id, name, email, role, passwordHash: hash, passwordSalt: salt, createdAt: daysAgo(240) };
}

const services: Service[] = [
  { id: 'srv_session', name: 'Индивидуальная встреча', durationMin: 60, price: 5000, accent: 'violet' },
  { id: 'srv_online', name: 'Онлайн-встреча', durationMin: 60, price: 4000, accent: 'cyan' },
  { id: 'srv_diagnostic', name: 'Диагностическая встреча', durationMin: 90, price: 6500, accent: 'fuchsia' },
  { id: 'srv_express', name: 'Экспресс-консультация', durationMin: 30, price: 2500, accent: 'amber' },
  { id: 'srv_package', name: 'Пакет из 5 встреч', durationMin: 300, price: 22000, accent: 'emerald' },
];

interface SeedClient {
  id: string;
  name: string;
  phone: string;
  email: string;
  telegram: string;
  birthDate: string;
  source: ClientSource;
  tags: string[];
  status: Client['status'];
  note: string;
  whatsappOptOut?: boolean;
  createdDaysAgo: number;
  visits: number;
}

const seedClients: SeedClient[] = [
  {
    id: 'cl_anna',
    name: 'Анна Ковалёва',
    phone: '+7 (916) 204-55-31',
    email: 'a.kovaleva@mail.ru',
    telegram: '@anna_kvl',
    birthDate: birthDate(3, 14, 1991),
    source: 'recommendation',
    tags: ['постоянная', 'пакет'],
    status: 'active',
    note: 'Работает с тревогой и выгоранием, встречаемся раз в две недели. Хочет вернуться к спорту.',
    createdDaysAgo: 210,
    visits: 9,
  },
  {
    id: 'cl_marina',
    name: 'Марина Одинцова',
    phone: '+7 (903) 771-04-88',
    email: 'marina.odintsova@gmail.com',
    telegram: '@marina_od',
    birthDate: birthDate(12, 3, 1988),
    source: 'instagram',
    tags: ['новый запрос'],
    status: 'active',
    note: 'Пришла с запросом про отношения и границы. Первая встреча — знакомство, дальше раз в неделю.',
    createdDaysAgo: 46,
    visits: 4,
  },
  {
    id: 'cl_igor',
    name: 'Игорь Лебедев',
    phone: '+7 (926) 118-90-77',
    email: 'i.lebedev@yandex.ru',
    telegram: '@igor_lb',
    birthDate: birthDate(7, 22, 1985),
    source: 'recommendation',
    tags: ['в работе', 'высокий чек'],
    status: 'active',
    note: 'Перфекционизм и рабочие перегрузки. Просил помочь со сном и режимом.',
    createdDaysAgo: 130,
    visits: 6,
  },
  {
    id: 'cl_olga',
    name: 'Ольга Смирнова',
    phone: '+7 (905) 332-19-45',
    email: 'o.smirnova@gmail.com',
    telegram: '@olga_smr',
    birthDate: birthDate(11, 9, 1995),
    source: 'site',
    tags: ['новичок'],
    status: 'lead',
    note: 'Оставила заявку с сайта. Хочет одну консультацию, чтобы понять, нужна ли работа дальше.',
    createdDaysAgo: 9,
    visits: 0,
  },
  {
    id: 'cl_dmitry',
    name: 'Дмитрий Соколов',
    phone: '+7 (917) 640-27-13',
    email: 'd.sokolov@outlook.com',
    telegram: '@dsokol',
    birthDate: birthDate(6, 30, 1979),
    source: 'avito',
    tags: ['пауза', 'после пакета'],
    status: 'paused',
    note: 'Прошли пакет из 5 встреч, взял паузу до марта. Договорились вернуться к вопросам карьеры.',
    createdDaysAgo: 300,
    visits: 5,
  },
  {
    id: 'cl_elena',
    name: 'Елена Фомина',
    phone: '+7 (962) 508-33-90',
    email: 'elena.fomina@mail.ru',
    telegram: '@elena_fm',
    birthDate: birthDate(3, 31, 1993),
    source: 'recommendation',
    tags: ['постоянная'],
    status: 'active',
    note: 'Мама в декрете, запрос на поддержку и восстановление ресурса. Онлайн раз в неделю.',
    createdDaysAgo: 170,
    visits: 8,
  },
  {
    id: 'cl_pavel',
    name: 'Павел Егоров',
    phone: '+7 (915) 220-06-41',
    email: 'p.egorov@gmail.com',
    telegram: '@pegorov',
    birthDate: birthDate(1, 18, 1990),
    source: 'repeat',
    tags: ['вернулся'],
    status: 'active',
    note: 'Возвращается второй раз: хочет разобрать конфликт с командой. Ценит конкретику и домашние задания.',
    createdDaysAgo: 520,
    visits: 3,
  },
  {
    id: 'cl_kristina',
    name: 'Кристина Белова',
    phone: '+7 (985) 412-77-05',
    email: 'k.belova@mail.ru',
    telegram: '@krisbelova',
    birthDate: birthDate(9, 6, 1997),
    source: 'instagram',
    tags: ['новичок', 'онлайн'],
    status: 'active',
    note: 'Тревога перед собеседованиями, работаем над опорой и речью о себе.',
    createdDaysAgo: 24,
    visits: 2,
  },
  {
    id: 'cl_sergey',
    name: 'Сергей Никитин',
    phone: '+7 (999) 780-12-90',
    email: 's.nikitin@gmail.com',
    telegram: '@snikitin',
    birthDate: birthDate(5, 12, 1972),
    source: 'site',
    tags: ['не дошёл'],
    status: 'lead',
    note: 'Записался на диагностику и отменил. Написал, что вернётся после отпуска.',
    createdDaysAgo: 63,
    visits: 0,
  },
  {
    id: 'cl_irina',
    name: 'Ирина Волкова',
    phone: '+7 (909) 155-73-64',
    email: 'irina.volkova@mail.ru',
    telegram: '@irina_vlk',
    birthDate: birthDate(8, 19, 1986),
    source: 'recommendation',
    tags: ['давно не была'],
    status: 'active',
    note: 'Прошли три встречи про границы на работе, дальше пропала из виду. Стоит мягко напомнить о себе.',
    whatsappOptOut: true,
    createdDaysAgo: 150,
    visits: 3,
  },
  {
    id: 'cl_vera',
    name: 'Вера Тарасова',
    phone: '+7 (931) 664-80-12',
    email: 'vera.tarasova@gmail.com',
    telegram: '@veratar',
    birthDate: birthDate(4, 27, 1983),
    source: 'other',
    tags: ['постоянная', 'утро'],
    status: 'active',
    note: 'Ходит по утрам до работы. Запрос — карьерный переход и страх публичных выступлений.',
    createdDaysAgo: 95,
    visits: 5,
  },
];

const clients: Client[] = seedClients.map((seed) => ({
  id: seed.id,
  name: seed.name,
  phone: seed.phone,
  email: seed.email,
  telegram: seed.telegram,
  birthDate: seed.birthDate,
  source: seed.source,
  tags: seed.tags,
  status: seed.status,
  note: seed.note,
  whatsappOptOut: seed.whatsappOptOut ?? false,
  ownerId: 'emp_anna',
  createdAt: daysAgo(seed.createdDaysAgo),
  updatedAt: daysAgo(Math.max(1, Math.round(seed.createdDaysAgo / 8))),
}));

const clientById = new Map(clients.map((client) => [client.id, client]));

function appointment(
  id: string,
  clientId: string,
  serviceIndex: number,
  startsAt: string,
  status: AppointmentStatus,
  note = ''
): Appointment {
  const service = services[serviceIndex];
  const client = clientById.get(clientId)!;
  return {
    id,
    clientId,
    serviceId: service.id,
    serviceName: service.name,
    startsAt,
    durationMin: service.durationMin,
    price: service.price,
    status,
    note,
    createdById: client.ownerId,
    createdAt: daysAgo(Math.max(1, Math.round((Date.now() - new Date(startsAt).getTime()) / 86400000 / 3))),
  };
}

const appointments: Appointment[] = [];

seedClients.forEach((seed, clientIndex) => {
  for (let visit = 0; visit < seed.visits; visit += 1) {
    const dayOffset =
      seed.id === 'cl_irina' ? -(70 + visit * 21) : -(6 + visit * 14 + (clientIndex % 5) * 2);
    appointments.push(
      appointment(
        `apt_${seed.id}_${visit}`,
        seed.id,
        visit === 0 && seed.tags.some((tag) => tag.includes('пакет'))
          ? 4
          : [0, 1, 2, 3][(clientIndex + visit) % 4],
        at(dayOffset, 10 + (visit % 4) * 2, visit % 2 === 0 ? 0 : 30),
        'done'
      )
    );
  }
});

appointments.push(
  appointment('apt_cancel_1', 'cl_sergey', 2, at(-41, 15), 'cancelled', 'Отменил за 3 часа, переносим на неопределённый срок.'),
  appointment('apt_noshow_1', 'cl_dmitry', 0, at(-22, 11), 'no_show', 'Не пришёл, не предупредил.'),
  appointment('apt_noshow_2', 'cl_marina', 1, at(-13, 19), 'no_show', 'Забыла про встречу, перенесли.')
);

const upcoming: [string, number, number, number][] = [
  ['cl_anna', 0, 0, 10],
  ['cl_kristina', 1, 0, 12],
  ['cl_igor', 2, 0, 16],
  ['cl_vera', 1, 0, 18],
  ['cl_marina', 0, 1, 11],
  ['cl_elena', 1, 1, 19],
  ['cl_pavel', 0, 2, 15],
  ['cl_anna', 0, 4, 10],
  ['cl_kristina', 1, 5, 12],
  ['cl_vera', 0, 7, 9],
];
upcoming.forEach(([clientId, serviceIndex, dayOffset, hour], index) => {
  appointments.push(
    appointment(`apt_plan_${index}`, clientId, serviceIndex, at(dayOffset, hour, index % 2 === 0 ? 0 : 30), 'planned')
  );
});

const transactions: Transaction[] = appointments
  .filter((item) => item.status === 'done')
  .map((item) => ({
    id: `txn_${item.id}`,
    clientId: item.clientId,
    description: `Оплата · ${item.serviceName}`,
    amount: item.price,
    currency: 'RUB',
    date: item.startsAt,
    documentId: null,
    appointmentId: item.id,
  }));

const interactions: Interaction[] = [];

seedClients.slice(0, 8).forEach((seed, index) => {
  interactions.push({
    id: `int_note_${seed.id}`,
    clientId: seed.id,
    kind: 'note',
    summary: seed.note,
    author: 'employee',
    employeeId: 'emp_anna',
    createdAt: daysAgo(seed.createdDaysAgo),
  });
  if (index % 2 === 0) {
    interactions.push({
      id: `int_msg_${seed.id}`,
      clientId: seed.id,
      kind: 'message',
      summary:
        index === 0
          ? 'Анна, добрый день! Напоминаю про встречу в четверг в 10:00.'
          : 'Добрый день! Подтверждаю встречу, всё в силе.',
      author: 'employee',
      employeeId: 'emp_anna',
      createdAt: daysAgo(4 + index),
    });
    interactions.push({
      id: `int_reply_${seed.id}`,
      clientId: seed.id,
      kind: 'message',
      summary: index === 0 ? 'Спасибо, буду. Можно начать с вопроса про сон?' : 'Спасибо! До встречи.',
      author: 'client',
      employeeId: null,
      createdAt: daysAgo(3 + index),
    });
  }
});

const tasks: Task[] = [
  {
    id: 'task_1',
    clientId: 'cl_olga',
    title: 'Позвонить Ольге — согласовать первую встречу',
    dueAt: at(0, 18),
    done: false,
    assigneeId: 'emp_anna',
    createdAt: daysAgo(2),
  },
  {
    id: 'task_2',
    clientId: 'cl_marina',
    title: 'Отправить счёт за пакет из 5 встреч',
    dueAt: at(0, 20),
    done: false,
    assigneeId: 'emp_anna',
    createdAt: daysAgo(1),
  },
  {
    id: 'task_3',
    clientId: 'cl_dmitry',
    title: 'Напомнить Дмитрию про возвращение в марте',
    dueAt: daysAgo(2),
    done: false,
    assigneeId: 'emp_anna',
    createdAt: daysAgo(10),
  },
  {
    id: 'task_4',
    clientId: null,
    title: 'Обновить расписание на следующую неделю',
    dueAt: at(1, 12),
    done: false,
    assigneeId: 'emp_anna',
    createdAt: daysAgo(1),
  },
  {
    id: 'task_5',
    clientId: 'cl_anna',
    title: 'Подготовить заметки по последней встрече',
    dueAt: daysAgo(1),
    done: true,
    assigneeId: 'emp_anna',
    createdAt: daysAgo(6),
  },
];

function document(
  id: string,
  clientId: string,
  template: DocumentRecord['template'],
  title: string,
  number: string,
  status: DocumentRecord['status'],
  amount: number,
  createdDaysAgo: number
): DocumentRecord {
  const client = clientById.get(clientId)!;
  const createdAt = daysAgo(createdDaysAgo);
  const dueDate = daysAgo(createdDaysAgo - 10);
  return {
    id,
    number,
    title,
    template,
    clientId,
    status,
    amount,
    currency: 'RUB',
    dueDate,
    content: renderTemplate({ template, client, company, amount, number, date: createdAt, dueDate }),
    createdById: 'emp_anna',
    createdAt,
    updatedAt: createdAt,
  };
}

const documents: DocumentRecord[] = [
  document('doc_1', 'cl_anna', 'contract', 'Договор на сопровождение', 'ДГ-2026-0001', 'signed', 5000, 205),
  document('doc_2', 'cl_anna', 'act', 'Акт за апрель', 'АК-2026-0001', 'paid', 10000, 46),
  document('doc_3', 'cl_marina', 'invoice', 'Счёт за пакет встреч', 'СЧ-2026-0001', 'sent', 22000, 6),
  document('doc_4', 'cl_kristina', 'consent', 'Согласие на обработку данных', 'СГ-2026-0001', 'signed', 0, 23),
  document('doc_5', 'cl_pavel', 'proposal', 'Предложение пакета встреч', 'КП-2026-0001', 'draft', 22000, 2),
];

// Дни рождения «скоро» — виджет остаётся живым в любой день года.
[0, 3, 9, 16].forEach((offset, index) => {
  const date = new Date(now);
  date.setDate(date.getDate() + offset);
  const target = clients[index];
  if (target) {
    target.birthDate = birthDate(date.getMonth() + 1, date.getDate(), 1985 + index * 2);
  }
});

const whatsapp: WhatsAppSettings = {
  signature: 'Анна Соколова · persona',
  quietFrom: 21,
  quietTo: 9,
  throttleMs: 1500,
};

const broadcasts: Broadcast[] = [
  {
    id: 'bc_demo',
    title: 'Напоминание о встречах на неделе',
    body: 'Здравствуйте, {{имя}}! Напоминаю о нашей встрече. Если планы изменились — просто напишите, перенесём.',
    audience: { statuses: ['active'], tags: [], sources: [], clientIds: [] },
    status: 'done',
    mode: 'link',
    createdById: 'emp_anna',
    createdAt: daysAgo(2),
    finishedAt: daysAgo(2),
  },
];

const broadcastRecipients: BroadcastRecipient[] = [
  ['bcr_1', 'cl_anna', 'sent', ''],
  ['bcr_2', 'cl_marina', 'sent', ''],
  ['bcr_3', 'cl_irina', 'skipped', 'opt_out'],
].map(([id, clientId, status, skipReason]) => {
  const client = clientById.get(clientId as string)!;
  return {
    id: id as string,
    broadcastId: 'bc_demo',
    clientId: client.id,
    name: client.name,
    phone: client.phone,
    text: `Здравствуйте, ${client.name.split(' ')[0]}! Напоминаю о нашей встрече. Если планы изменились — просто напишите, перенесём.`,
    status: status as BroadcastRecipient['status'],
    skipReason: skipReason as string,
    error: '',
    providerId: '',
    sentAt: status === 'sent' ? daysAgo(2) : null,
  };
});

export function buildSeed(): DB {
  return {
    version: DB_VERSION,
    employees: [
      employee('emp_anna', 'Анна Соколова', 'anna@sokolova.help', 'admin'),
      employee('emp_elena', 'Елена Петрова', 'elena.p@clientdesk.ai', 'manager'),
    ],
    clients,
    services,
    appointments,
    tasks,
    documents,
    interactions,
    transactions,
    broadcasts,
    broadcastRecipients,
    whatsapp,
    company,
    seededAt: new Date().toISOString(),
  };
}
