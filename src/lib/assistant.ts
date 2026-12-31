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
}

/**
 * Heuristic assistant. Runs fully offline so the demo needs no API key;
 * swap the body of `suggestDocumentFields` for an LLM call when a key is available.
 */
export function suggestDocumentFields({ client, template, documentsCount, paidTotal }: AssistantContext): FieldSuggestion[] {
  const suggestions: FieldSuggestion[] = [];
  const isFirstDeal = documentsCount === 0;
  const isLead = client.status === 'lead';

  if (client.inn && client.address) {
    suggestions.push({
      field: 'requisites',
      label: 'Полные реквизиты клиента',
      include: true,
      reason: 'ИНН и адрес заполнены — можно указать их в преамбуле и разделе «Реквизиты сторон».',
    });
  } else {
    const missing = [!client.inn && 'ИНН', !client.address && 'адрес'].filter(Boolean).join(' и ');
    suggestions.push({
      field: 'requisites',
      label: 'Полные реквизиты клиента',
      include: false,
      reason: `Не заполнено: ${missing}. В документе будет пометка «уточняется» — запросите данные до отправки.`,
    });
  }

  suggestions.push(
    client.bio
      ? {
          field: 'scope',
          label: 'Описание задач клиента в разделе «Предмет»',
          include: true,
          reason: 'В карточке клиента есть описание — оно подставлено в состав услуг, чтобы документ не был общим.',
        }
      : {
          field: 'scope',
          label: 'Описание задач клиента в разделе «Предмет»',
          include: false,
          reason: 'Описание в карточке пустое — добавьте его, иначе документ останется шаблонным.',
        }
  );

  if (isLead || isFirstDeal) {
    suggestions.push({
      field: 'prepayment',
      label: 'Предоплата 50%',
      include: true,
      reason: 'Нет истории платежей по клиенту — предоплата снижает риск.',
    });
    suggestions.push({
      field: 'discount',
      label: 'Скидка 10% на первый проект',
      include: true,
      reason: 'Клиент на этапе лида, скидка помогает закрыть сделку. В документ добавлено примечание о скидке.',
    });
  } else {
    suggestions.push({
      field: 'prepayment',
      label: 'Предоплата 50%',
      include: false,
      reason: `Клиент уже оплатил ${paidTotal > 0 ? 'услуги' : 'счета'} и имеет историю — предложите отсрочку 14 дней вместо предоплаты.`,
    });
  }

  if (isFirstDeal && template !== 'nda') {
    suggestions.push({
      field: 'nda',
      label: 'Отдельное NDA перед передачей данных',
      include: true,
      reason: 'Договорённостей с клиентом ещё нет, а для внедрения нужны данные сотрудников — сначала NDA.',
    });
  }

  if (paidTotal > 0 && client.status === 'active') {
    suggestions.push({
      field: 'sla',
      label: 'Пункт о SLA 4 часа',
      include: true,
      reason: 'Действующий клиент с оплатами — добавьте уровень сервиса, это частый запрос при продлении.',
    });
  }

  return suggestions;
}

export function estimateAmount(template: TemplateId, client: Client, documentsCount: number) {
  const base = getTemplate(template).defaultAmount;
  if (!base) return 0;
  let factor = 1;
  if (client.status === 'lead') factor = 0.9;
  if (client.status === 'active') factor = 1.2;
  if (documentsCount > 2) factor += 0.1;
  return Math.round((base * factor) / 1000) * 1000;
}

export function assistantNotes(suggestions: FieldSuggestion[]) {
  const lines: string[] = [];
  if (suggestions.some((s) => s.field === 'discount' && s.include)) {
    lines.push('Предоставляется скидка 10% на первый проект.');
  }
  if (suggestions.some((s) => s.field === 'sla' && s.include)) {
    lines.push('Уровень сервиса (SLA): реакция на обращение — до 4 рабочих часов.');
  }
  if (suggestions.some((s) => s.field === 'nda' && s.include)) {
    lines.push('Передача данных сотрудников выполняется после подписания отдельного соглашения о конфиденциальности.');
  }
  return lines.join(' ');
}
