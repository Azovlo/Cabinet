import fs from 'node:fs/promises';
import path from 'node:path';
import { normalizePhone, phoneDigits } from './whatsapp.ts';

/** Server-side WhatsApp transport. Credentials live in env, never in the DB. */

export type WhatsAppMode = 'link' | 'mock' | 'cloud' | 'green' | 'twilio';

export interface WhatsAppConfig {
  mode: WhatsAppMode;
  label: string;
  automatic: boolean;
  ready: boolean;
  reason: string;
  from: string;
}

const DATA_DIR = process.env.CABINET_DATA_DIR ?? path.join(process.cwd(), 'data');
const OUTBOX_FILE = path.join(DATA_DIR, 'whatsapp-outbox.jsonl');

export function getWhatsAppConfig(): WhatsAppConfig {
  const raw = (process.env.WHATSAPP_PROVIDER ?? 'link').toLowerCase();
  const mode: WhatsAppMode = (['link', 'mock', 'cloud', 'green', 'twilio'] as const).includes(raw as WhatsAppMode)
    ? (raw as WhatsAppMode)
    : 'link';

  if (mode === 'cloud') {
    const ready = Boolean(process.env.WHATSAPP_CLOUD_TOKEN && process.env.WHATSAPP_PHONE_NUMBER_ID);
    return {
      mode,
      label: 'WhatsApp Cloud API',
      automatic: true,
      ready,
      reason: ready
        ? 'Отправка идёт через официальный API Meta.'
        : 'Задайте WHATSAPP_CLOUD_TOKEN и WHATSAPP_PHONE_NUMBER_ID.',
      from: process.env.WHATSAPP_DISPLAY_PHONE ?? '',
    };
  }

  if (mode === 'green') {
    const ready = Boolean(process.env.WHATSAPP_GREEN_ID && process.env.WHATSAPP_GREEN_TOKEN);
    return {
      mode,
      label: 'Green-API',
      automatic: true,
      ready,
      reason: ready
        ? 'Отправка идёт через ваш инстанс Green-API.'
        : 'Задайте WHATSAPP_GREEN_ID и WHATSAPP_GREEN_TOKEN.',
      from: process.env.WHATSAPP_DISPLAY_PHONE ?? '',
    };
  }

  if (mode === 'twilio') {
    const ready = Boolean(
      process.env.WHATSAPP_TWILIO_SID && process.env.WHATSAPP_TWILIO_TOKEN && process.env.WHATSAPP_TWILIO_FROM
    );
    return {
      mode,
      label: 'Twilio WhatsApp',
      automatic: true,
      ready,
      reason: ready
        ? 'Отправка идёт через Twilio.'
        : 'Задайте WHATSAPP_TWILIO_SID, WHATSAPP_TWILIO_TOKEN и WHATSAPP_TWILIO_FROM.',
      from: process.env.WHATSAPP_TWILIO_FROM ?? '',
    };
  }

  if (mode === 'mock') {
    return {
      mode,
      label: 'Тестовый режим',
      automatic: true,
      ready: true,
      reason: 'Сообщения не уходят в WhatsApp, а пишутся в data/whatsapp-outbox.jsonl.',
      from: 'mock',
    };
  }

  return {
    mode: 'link',
    label: 'Через WhatsApp Web',
    automatic: false,
    ready: true,
    reason:
      'Панель готовит сообщения и открывает WhatsApp в один клик. Для автоматической отправки подключите Cloud API, Green-API или Twilio.',
    from: '',
  };
}

export interface SendResult {
  ok: boolean;
  mode: WhatsAppMode;
  error?: string;
  providerId?: string;
  link?: string;
}

async function request(url: string, init: RequestInit): Promise<Response> {
  return fetch(url, { ...init, signal: AbortSignal.timeout(20_000) });
}

async function readError(response: Response) {
  const raw = await response.text().catch(() => '');
  try {
    const parsed = JSON.parse(raw) as Record<string, unknown>;
    const error = parsed.error as { message?: string } | string | undefined;
    if (typeof error === 'string') return error;
    if (error?.message) return error.message;
    return raw.slice(0, 240);
  } catch {
    return raw.slice(0, 240) || `HTTP ${response.status}`;
  }
}

async function logToOutbox(entry: Record<string, unknown>) {
  await fs.mkdir(DATA_DIR, { recursive: true });
  await fs.appendFile(OUTBOX_FILE, `${JSON.stringify(entry)}\n`, 'utf8');
}

export async function sendWhatsAppMessage(input: { phone: string; text: string }): Promise<SendResult> {
  const config = getWhatsAppConfig();
  const to = phoneDigits(normalizePhone(input.phone) || input.phone);

  if (!config.automatic) {
    return { ok: false, mode: config.mode, error: 'Режим без автоматической отправки' };
  }
  if (!config.ready) {
    return { ok: false, mode: config.mode, error: config.reason };
  }

  if (config.mode === 'mock') {
    const providerId = `mock_${Date.now()}_${to.slice(-4)}`;
    await logToOutbox({ at: new Date().toISOString(), to: input.phone, text: input.text, providerId });
    return { ok: true, mode: config.mode, providerId };
  }

  if (config.mode === 'cloud') {
    const base = process.env.WHATSAPP_CLOUD_BASE ?? 'https://graph.facebook.com';
    const url = `${base}/v21.0/${process.env.WHATSAPP_PHONE_NUMBER_ID}/messages`;
    try {
      const response = await request(url, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${process.env.WHATSAPP_CLOUD_TOKEN}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          messaging_product: 'whatsapp',
          recipient_type: 'individual',
          to,
          type: 'text',
          text: { preview_url: false, body: input.text },
        }),
      });
      if (!response.ok) return { ok: false, mode: config.mode, error: await readError(response) };
      const data = (await response.json()) as { messages?: { id?: string }[] };
      return { ok: true, mode: config.mode, providerId: data.messages?.[0]?.id };
    } catch (error) {
      return { ok: false, mode: config.mode, error: (error as Error).message };
    }
  }

  if (config.mode === 'green') {
    const base = process.env.WHATSAPP_GREEN_BASE ?? 'https://api.green-api.com';
    const url = `${base}/waInstance${process.env.WHATSAPP_GREEN_ID}/sendMessage/${process.env.WHATSAPP_GREEN_TOKEN}`;
    try {
      const response = await request(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ chatId: `${to}@c.us`, message: input.text }),
      });
      if (!response.ok) return { ok: false, mode: config.mode, error: await readError(response) };
      const data = (await response.json()) as { idMessage?: string };
      return { ok: true, mode: config.mode, providerId: data.idMessage };
    } catch (error) {
      return { ok: false, mode: config.mode, error: (error as Error).message };
    }
  }

  const sid = process.env.WHATSAPP_TWILIO_SID as string;
  const base = process.env.WHATSAPP_TWILIO_BASE ?? 'https://api.twilio.com';
  const url = `${base}/2010-04-01/Accounts/${sid}/Messages.json`;
  const auth = Buffer.from(`${sid}:${process.env.WHATSAPP_TWILIO_TOKEN}`).toString('base64');
  try {
    const response = await request(url, {
      method: 'POST',
      headers: {
        Authorization: `Basic ${auth}`,
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: new URLSearchParams({
        To: `whatsapp:+${to}`,
        From: process.env.WHATSAPP_TWILIO_FROM as string,
        Body: input.text,
      }),
    });
    if (!response.ok) return { ok: false, mode: config.mode, error: await readError(response) };
    const data = (await response.json()) as { sid?: string };
    return { ok: true, mode: config.mode, providerId: data.sid };
  } catch (error) {
    return { ok: false, mode: config.mode, error: (error as Error).message };
  }
}
