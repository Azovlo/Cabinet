/** Minimal CSV parser for contact lists: `имя; телефон; теги` in any order. */

export interface ParsedContact {
  name: string;
  phone: string;
  tags: string;
  note: string;
}

function splitLine(line: string, delimiter: string) {
  const cells: string[] = [];
  let current = '';
  let quoted = false;
  for (let index = 0; index < line.length; index += 1) {
    const char = line[index];
    if (char === '"') {
      if (quoted && line[index + 1] === '"') {
        current += '"';
        index += 1;
      } else {
        quoted = !quoted;
      }
      continue;
    }
    if (char === delimiter && !quoted) {
      cells.push(current);
      current = '';
      continue;
    }
    current += char;
  }
  cells.push(current);
  return cells.map((cell) => cell.trim());
}

function detectDelimiter(line: string) {
  const candidates = [';', '\t', ','];
  return candidates
    .map((delimiter) => ({ delimiter, count: line.split(delimiter).length }))
    .sort((a, b) => b.count - a.count)[0].delimiter;
}

const PHONE_LIKE = /^[+\d][\d\s()\-]{6,}$/;

export function parseContactsCsv(raw: string): ParsedContact[] {
  const lines = raw
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line && !line.startsWith('#'));

  if (!lines.length) return [];

  const delimiter = detectDelimiter(lines[0]);
  let rows = lines.map((line) => splitLine(line, delimiter));

  const header = rows[0].map((cell) => cell.toLowerCase());
  const looksLikeHeader = header.some((cell) => /имя|name|фио|клиент/.test(cell)) && header.some((cell) => /тел|phone|номер|whatsapp/.test(cell));
  if (looksLikeHeader) rows = rows.slice(1);

  const nameIndex = header.findIndex((cell) => /имя|name|фио|клиент/.test(cell));
  const phoneIndex = header.findIndex((cell) => /тел|phone|номер|whatsapp/.test(cell));
  const tagIndex = header.findIndex((cell) => /тег|tag|групп/.test(cell));
  const noteIndex = header.findIndex((cell) => /замет|note|коммент/.test(cell));

  return rows
    .map((cells) => {
      let name = nameIndex >= 0 ? cells[nameIndex] ?? '' : '';
      let phone = phoneIndex >= 0 ? cells[phoneIndex] ?? '' : '';
      let tags = tagIndex >= 0 ? cells[tagIndex] ?? '' : '';
      let note = noteIndex >= 0 ? cells[noteIndex] ?? '' : '';

      if (!phone) {
        const phoneCell = cells.find((cell) => PHONE_LIKE.test(cell));
        phone = phoneCell ?? '';
        const rest = cells.filter((cell) => cell && cell !== phoneCell);
        if (!name && rest.length) name = rest[0];
        if (!tags && rest.length > 1) tags = rest.slice(1).join(', ');
      }

      return { name: name.trim(), phone: phone.trim(), tags: tags.trim(), note: note.trim() };
    })
    .filter((row) => row.phone || row.name);
}
