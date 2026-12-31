import { getTemplate } from './templates';
import type { Client, TemplateId } from './types';

export interface FieldSuggestion {
  field: string;
  label: string;
  include: boolean;
  reason: string;
}

export interface AssistantContext {
  client: Client;
  template: TemplateId;
  documentsCount: number;
  paidTotal: number;
  visitsCount: number;
}

/**
 * Offline assistant: reads the client card and suggests what to put into the document.
 * Swap the body for an LLM call when an API key is available.
 */
export function suggestDocumentFields({
  client,
  template,
  documentsCount,
  paidTotal,
  visitsCount,
}: AssistantContext): FieldSuggestion[] {
  const suggestions: FieldSuggestion[] = [];
  const isNewcomer = visitsCount === 0;
  const isRegular = visitsCount >= 4;
  const hasContacts = Boolean(client.phone || client.telegram);

  suggestions.push(
    hasContacts
      ? {
          field: 'contacts',
          label: 'Контакты клиента в шапке',
          include: true,
          reason: `Телефон${client.telegram ? ' и Telegram' : ''} заполнены — клиенту будет проще сверить документ со своей записью.`,
        }
      : {
          field: 'contacts',
          label: 'Контакты клиента в шапке',
          include: false,
          reason: 'Нет ни телефона, ни Telegram — документ некуда отправить. Заполните контакты в карточке.',
        }
  );

  suggestions.push(
    client.note
      ? {
          field: 'scope',
          label: 'Запрос клиента в разделе «Содержание»',
          include: true,
          reason: 'В карточке есть описание запроса — оно подставляется в документ, чтобы не было общих формулировок.',
        }
      : {
          field: 'scope',
          label: 'Запрос клиента в разделе «Содержание»',
          include: false,
          reason: 'Описание пустое — документ останется шаблонным. Добавьте пару строк о запросе.',
        }
  );

  if (template !== 'consent' && !documentsCount) {
    suggestions.push({
      field: 'consent',
      label: 'Согласие на обработку данных',
      include: true,
      reason: 'Перед первой работой нужно согласие по 152-ФЗ: в документе есть пункт об обработке данных.',
    });
  }

  if (isNewcomer) {
    suggestions.push({
      field: 'prepayment',
      label: 'Оплата до встречи',
      include: true,
      reason: 'Истории визитов нет — оплата заранее снижает риск неявки.',
    });
    suggestions.push({
      field: 'discount',
      label: 'Скидка 10% на первую встречу',
      include: true,
      reason: 'Клиент пришёл впервые, скидка помогает дойти до встречи. В документ добавится примечание.',
    });
  } else if (isRegular) {
    suggestions.push({
      field: 'package',
      label: 'Пакет из 5 встреч вместо разовых',
      include: true,
      reason: `У клиента уже ${visitsCount} визитов — пакет выгоднее и снижает количество отмен.`,
    });
  } else {
    suggestions.push({
      field: 'cancellation',
      label: 'Правило переноса за 24 часа',
      include: true,
      reason: 'Клиент в процессе — правило переноса стоит зафиксировать письменно.',
    });
  }

  if (paidTotal > 0 && client.status === 'active') {
    suggestions.push({
      field: 'loyalty',
      label: 'Пункт о приоритетной записи',
      include: true,
      reason: 'Клиент уже оплачивал услуги — приоритетный слот в расписании уместен как благодарность.',
    });
  }

  return suggestions;
}

export function estimateAmount(template: TemplateId, client: Client, visitsCount: number) {
  const base = getTemplate(template).defaultAmount;
  if (!base) return 0;
  let factor = 1;
  if (visitsCount === 0) factor = 0.9;
  if (visitsCount >= 6) factor = 1.05;
  if (client.status === 'paused') factor = 0.95;
  return Math.round((base * factor) / 100) * 100;
}

export function assistantNotes(suggestions: FieldSuggestion[]) {
  const lines: string[] = [];
  if (suggestions.some((item) => item.field === 'discount' && item.include)) {
    lines.push('Скидка 10% на первую встречу.');
  }
  if (suggestions.some((item) => item.field === 'package' && item.include)) {
    lines.push('Пакет из 5 встреч: цена фиксируется на момент оплаты.');
  }
  if (suggestions.some((item) => item.field === 'cancellation' && item.include)) {
    lines.push('Перенос встречи — не позднее чем за 24 часа.');
  }
  if (suggestions.some((item) => item.field === 'loyalty' && item.include)) {
    lines.push('Приоритетная запись в расписании для постоянного клиента.');
  }
  return lines.join(' ');
}
