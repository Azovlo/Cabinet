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

export type ClientStatus = 'active' | 'lead' | 'inactive';

export interface Client {
  id: string;
  name: string;
  contact: string;
  email: string;
  phone: string;
  website: string;
  inn: string;
  address: string;
  status: ClientStatus;
  bio: string;
  ownerId: string;
  createdAt: string;
  updatedAt: string;
}

export type DocStatus = 'draft' | 'sent' | 'signed' | 'paid';

export type TemplateId = 'contract' | 'invoice' | 'proposal' | 'act' | 'nda';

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
  employees: Employee[];
  clients: Client[];
  documents: DocumentRecord[];
  interactions: Interaction[];
  transactions: Transaction[];
  company: Company;
  seededAt: string;
}
