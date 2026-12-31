import assert from 'node:assert/strict';
import {
  normalizePhone, isValidPhone, waLink, renderMessage, prepareRecipients,
  statsOf, isQuietHour, formatPhone,
} from '../src/lib/whatsapp.ts';
import { parseContactsCsv } from '../src/lib/csv.ts';
import type { Client } from '../src/lib/types.ts';

// phones
assert.equal(normalizePhone('8 (916) 204-55-31'), '+79162045531');
assert.equal(normalizePhone('9162045531'), '+79162045531');
assert.equal(normalizePhone('+7 916 204 55 31'), '+79162045531');
assert.equal(normalizePhone('+44 20 7946 0958'), '+442079460958');
assert.equal(normalizePhone('123'), '');
assert.equal(isValidPhone('+79162045531'), true);
assert.equal(isValidPhone('123'), false);
assert.equal(formatPhone('+79162045531'), '+7 (916) 204-55-31');
assert.equal(waLink('8 916 204-55-31', 'привет'), 'https://wa.me/79162045531?text=%D0%BF%D1%80%D0%B8%D0%B2%D0%B5%D1%82');

// rendering
const client = { name: 'Анна Ковалёва', phone: '+7 (916) 204-55-31' } as Client;
assert.equal(renderMessage('Привет, {{имя}}!', client), 'Привет, Анна!');
assert.equal(renderMessage('{{имя_полное}} · {{телефон}}', client), 'Анна Ковалёва · +7 (916) 204-55-31');
assert.equal(renderMessage('Текст', client, { signature: 'Анна' }), 'Текст\n\nАнна');

// csv
const csv = `Имя;Телефон;Теги
Анна;8 (916) 204-55-31;постоянная
Борис;+7 903 111-22-33;"онлайн, пакет"
+7 921 555-11-22`;
const parsed = parseContactsCsv(csv);
assert.equal(parsed.length, 3);
assert.equal(parsed[0].name, 'Анна');
assert.equal(parsed[1].tags, 'онлайн, пакет');
assert.equal(parsed[2].phone, '+7 921 555-11-22');

const single = parseContactsCsv('89037710488\n+79161234567');
assert.equal(single.length, 2);
assert.equal(single[0].phone, '89037710488');

// audience + skip logic
const clients = [
  { id: 'a', name: 'Анна Ковалёва', phone: '+7 (916) 204-55-31', status: 'active', source: 'site', tags: ['пакет'], whatsappOptOut: false },
  { id: 'b', name: 'Борис', phone: '8 903 111-22-33', status: 'active', source: 'site', tags: [], whatsappOptOut: true },
  { id: 'c', name: 'Вера', phone: 'нет', status: 'active', source: 'site', tags: [], whatsappOptOut: false },
  { id: 'd', name: 'Дубль', phone: '+79162045531', status: 'active', source: 'site', tags: [], whatsappOptOut: false },
  { id: 'e', name: 'Лид', phone: '+7 921 000-11-22', status: 'lead', source: 'site', tags: [], whatsappOptOut: false },
] as unknown as Client[];

const rows = prepareRecipients(clients, { statuses: ['active'], tags: [], sources: [], clientIds: [] }, 'Привет, {{имя}}!');
assert.deepEqual(rows.map((r) => [r.clientId, r.status, r.skipReason]), [
  ['a', 'pending', ''],
  ['b', 'skipped', 'opt_out'],
  ['c', 'skipped', 'no_phone'],
  ['d', 'skipped', 'duplicate'],
]);
assert.equal(rows[0].text, 'Привет, Анна!');

const manual = prepareRecipients(clients, { statuses: [], tags: [], sources: [], clientIds: ['e'] }, 'Привет');
assert.equal(manual.length, 1);
assert.equal(manual[0].phone, '+79210001122');

const stats = statsOf(rows.map((r, i) => ({ ...r, id: String(i), broadcastId: 'x', error: '', providerId: '', sentAt: null, phone: r.phone, text: r.text })) as never);
assert.deepEqual(stats, { total: 4, pending: 1, sent: 0, failed: 0, skipped: 3 });

assert.equal(isQuietHour(new Date('2026-01-01T23:00:00'), 21, 9), true);
assert.equal(isQuietHour(new Date('2026-01-01T10:00:00'), 21, 9), false);
assert.equal(isQuietHour(new Date('2026-01-01T03:00:00'), 21, 9), true);
assert.equal(isQuietHour(new Date('2026-01-01T03:00:00'), 0, 0), false);

console.log('whatsapp/csv tests: OK');

// --- transport adapters against a local stub server (no external calls) ---
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import fs from 'node:fs/promises';

interface Captured {
  method: string;
  url: string;
  headers: http.IncomingHttpHeaders;
  body: string;
}

const captured: Captured[] = [];
let reply: { status: number; body: Record<string, unknown> } = { status: 200, body: { messages: [{ id: 'wamid.stub' }] } };

const stub = http.createServer((req, res) => {
  let body = '';
  req.on('data', (chunk) => (body += chunk));
  req.on('end', () => {
    captured.push({ method: req.method ?? '', url: req.url ?? '', headers: req.headers, body });
    res.writeHead(reply.status, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify(reply.body));
  });
});

await new Promise<void>((resolve) => stub.listen(0, '127.0.0.1', resolve));
const address = stub.address();
const base = `http://127.0.0.1:${typeof address === 'object' && address ? address.port : 0}`;

process.env.CABINET_DATA_DIR = await fs.mkdtemp(path.join(os.tmpdir(), 'cabinet-wa-'));
const { sendWhatsAppMessage, getWhatsAppConfig } = await import('../src/lib/whatsapp-server.ts');

// mock mode
process.env.WHATSAPP_PROVIDER = 'mock';
assert.equal(getWhatsAppConfig().mode, 'mock');
const mock = await sendWhatsAppMessage({ phone: '+79162045531', text: 'Привет' });
assert.equal(mock.ok, true);
const outbox = await fs.readFile(path.join(process.env.CABINET_DATA_DIR, 'whatsapp-outbox.jsonl'), 'utf8');
assert.match(outbox, /79162045531/);

// cloud api
process.env.WHATSAPP_PROVIDER = 'cloud';
process.env.WHATSAPP_CLOUD_TOKEN = 'token';
process.env.WHATSAPP_PHONE_NUMBER_ID = '123456';
process.env.WHATSAPP_CLOUD_BASE = base;
assert.equal(getWhatsAppConfig().ready, true);
const cloud = await sendWhatsAppMessage({ phone: '8 (916) 204-55-31', text: 'Здравствуйте' });
assert.equal(cloud.ok, true);
assert.equal(cloud.providerId, 'wamid.stub');
const cloudRequest = captured.at(-1)!;
assert.equal(cloudRequest.url, '/v21.0/123456/messages');
assert.equal(cloudRequest.headers.authorization, 'Bearer token');
const cloudBody = JSON.parse(cloudRequest.body);
assert.equal(cloudBody.to, '79162045531');
assert.equal(cloudBody.text.body, 'Здравствуйте');
assert.equal(cloudBody.messaging_product, 'whatsapp');

// cloud api error is surfaced
reply = { status: 400, body: { error: { message: 'Invalid parameter' } } };
const failed = await sendWhatsAppMessage({ phone: '+79162045531', text: 'x' });
assert.equal(failed.ok, false);
assert.equal(failed.error, 'Invalid parameter');
reply = { status: 200, body: { messages: [{ id: 'wamid.stub' }] } };

// green api
process.env.WHATSAPP_PROVIDER = 'green';
process.env.WHATSAPP_GREEN_ID = '1234';
process.env.WHATSAPP_GREEN_TOKEN = 'secret';
process.env.WHATSAPP_GREEN_BASE = base;
const green = await sendWhatsAppMessage({ phone: '+7 916 204-55-31', text: 'Привет' });
assert.equal(green.ok, true);
const greenRequest = captured.at(-1)!;
assert.equal(greenRequest.url, '/waInstance1234/sendMessage/secret');
assert.equal(JSON.parse(greenRequest.body).chatId, '79162045531@c.us');

// twilio
process.env.WHATSAPP_PROVIDER = 'twilio';
process.env.WHATSAPP_TWILIO_SID = 'AC123';
process.env.WHATSAPP_TWILIO_TOKEN = 'twoken';
process.env.WHATSAPP_TWILIO_FROM = 'whatsapp:+14155238886';
process.env.WHATSAPP_TWILIO_BASE = base;
reply = { status: 200, body: { sid: 'SM123' } };
const twilio = await sendWhatsAppMessage({ phone: '+7 916 204-55-31', text: 'Привет' });
assert.equal(twilio.ok, true);
assert.equal(twilio.providerId, 'SM123');
const twilioRequest = captured.at(-1)!;
assert.equal(twilioRequest.url, '/2010-04-01/Accounts/AC123/Messages.json');
const twilioBody = new URLSearchParams(twilioRequest.body);
assert.equal(twilioBody.get('To'), 'whatsapp:+79162045531');
assert.equal(twilioBody.get('From'), 'whatsapp:+14155238886');

// missing credentials -> not ready, no request
delete process.env.WHATSAPP_TWILIO_TOKEN;
assert.equal(getWhatsAppConfig().ready, false);
const before = captured.length;
const notReady = await sendWhatsAppMessage({ phone: '+79162045531', text: 'x' });
assert.equal(notReady.ok, false);
assert.equal(captured.length, before);

stub.close();
console.log('whatsapp transport tests: OK');
