export type Role = 'admin' | 'manager';

export interface Employee {
  id: string;
  name: string;
  email: string;
  role: Role;
  passwordHash: string;
  passwordSalt: string;
  createdAt: string;
}

export type ClientStatus = 'active' | 'lead' | 'paused';

export type ClientSource = 'recommendation' | 'instagram' | 'site' | 'avito' | 'repeat' | 'other';

export interface Client {
  id: string;
  name: string;
  phone: string;
  email: string;
  telegram: string;
  birthDate: string;
  source: ClientSource;
  tags: string[];
  status: ClientStatus;
  note: string;
  ownerId: string;
  createdAt: string;
  updatedAt: string;
}

export interface Service {
  id: string;
  name: string;
  durationMin: number;
  price: number;
  accent: string;
}

export type AppointmentStatus = 'planned' | 'done' | 'no_show' | 'cancelled';

export interface Appointment {
  id: string;
  clientId: string;
  serviceId: string;
  serviceName: string;
  startsAt: string;
  durationMin: number;
  price: number;
  status: AppointmentStatus;
  note: string;
  createdById: string;
  createdAt: string;
}

export interface Task {
  id: string;
  clientId: string | null;
  title: string;
  dueAt: string;
  done: boolean;
  assigneeId: string;
  createdAt: string;
}

export type DocStatus = 'draft' | 'sent' | 'signed' | 'paid';

export type TemplateId = 'contract' | 'invoice' | 'act' | 'consent' | 'proposal';

export interface DocumentRecord {
  id: string;
  number: string;
  title: string;
  template: TemplateId;
  clientId: string;
  status: DocStatus;
  amount: number;
  currency: string;
  dueDate: string;
  content: string;
  createdById: string;
  createdAt: string;
  updatedAt: string;
}

export type InteractionKind = 'message' | 'note' | 'call' | 'meeting' | 'email';

export interface Interaction {
  id: string;
  clientId: string;
  kind: InteractionKind;
  summary: string;
  author: 'employee' | 'client';
  employeeId: string | null;
  createdAt: string;
}

export interface Transaction {
  id: string;
  clientId: string;
  description: string;
  amount: number;
  currency: string;
  date: string;
  documentId: string | null;
  appointmentId: string | null;
}

export interface Company {
  name: string;
  legalName: string;
  inn: string;
  kpp: string;
  address: string;
  bankName: string;
  bik: string;
  account: string;
  corrAccount: string;
  phone: string;
  email: string;
  site: string;
  signer: string;
  signerTitle: string;
}

export interface DB {
  version: number;
  employees: Employee[];
  clients: Client[];
  services: Service[];
  appointments: Appointment[];
  tasks: Task[];
  documents: DocumentRecord[];
  interactions: Interaction[];
  transactions: Transaction[];
  company: Company;
  seededAt: string;
}
