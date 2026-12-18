export interface BulkRecipientRow {
  person: string;
  org: string;
  rep: string;
  customMessage: string;
}

export interface BulkGeneratedRow extends BulkRecipientRow {
  url: string;
  shortId?: string;
  isShort: boolean;
}

/**
 * Parses a UTF-8 CSV file (with optional BOM) into BulkRecipientRow[].
 * Accepts Thai or English headers: person/name/ชื่อผู้รับ, org/company/บริษัท, rep/sender/ผู้ส่ง, message/คำอวยพร
 */
export function parseRecipientsCsv(text: string, fallbackRep: string): BulkRecipientRow[] {
  const clean = text.replace(/^\uFEFF/, '').trim();
  if (!clean) return [];

  const rows: string[][] = [];
  let row: string[] = [];
  let field = '';
  let inQuotes = false;

  for (let i = 0; i < clean.length; i++) {
    const ch = clean[i];
    const next = clean[i + 1];

    if (inQuotes) {
      if (ch === '"' && next === '"') {
        field += '"';
        i++;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        field += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ',') {
      row.push(field.trim());
      field = '';
    } else if (ch === '\r' && next === '\n') {
      row.push(field.trim());
      rows.push(row);
      row = [];
      field = '';
      i++;
    } else if (ch === '\n' || ch === '\r') {
      row.push(field.trim());
      rows.push(row);
      row = [];
      field = '';
    } else {
      field += ch;
    }
  }
  if (field.length > 0 || row.length > 0) {
    row.push(field.trim());
    rows.push(row);
  }

  if (rows.length === 0) return [];

  const firstRowLower = rows[0].map((c) => c.toLowerCase());
  const looksLikeHeader = firstRowLower.some((h) =>
    ['person', 'name', 'recipient', 'org', 'company', 'ชื่อผู้รับ', 'ชื่อลูกค้า', 'บริษัท'].includes(h),
  );

  let personIdx = 0;
  let orgIdx = 1;
  let repIdx = 2;
  let msgIdx = 3;
  let startRow = 0;

  if (looksLikeHeader) {
    startRow = 1;
    const findIdx = (keys: string[], def: number) => {
      const found = firstRowLower.findIndex((h) => keys.some((k) => h.includes(k)));
      return found >= 0 ? found : def;
    };
    personIdx = findIdx(['person', 'name', 'recipient', 'ชื่อผู้รับ', 'ชื่อลูกค้า'], 0);
    orgIdx = findIdx(['org', 'company', 'บริษัท', 'องค์กร'], 1);
    repIdx = findIdx(['rep', 'sender', 'sales', 'ผู้ส่ง', 'เซลล์'], 2);
    msgIdx = findIdx(['message', 'wish', 'greeting', 'คำอวยพร'], 3);
  }

  const parsed: BulkRecipientRow[] = [];
  for (let r = startRow; r < rows.length; r++) {
    const cols = rows[r];
    const person = (cols[personIdx] || '').trim().slice(0, 60);
    const org = (cols[orgIdx] || '').trim().slice(0, 100);
    const rep = (cols[repIdx] || fallbackRep || '').trim().slice(0, 60);
    const customMessage = (cols[msgIdx] || '').trim().slice(0, 300);
    if (!person || !org) continue;
    parsed.push({ person, org, rep, customMessage });
  }
  return parsed;
}

function escapeCsvCell(value: string): string {
  if (/[",\r\n]/.test(value)) {
    return `"${value.replaceAll('"', '""')}"`;
  }
  return value;
}

export function downloadSampleCsv(): void {
  const sample = [
    'person,org,rep,message',
    'คุณณิชา,บริษัท ตัวอย่าง จำกัด,มินตรา,',
    'คุณธนพล,หจก. ก้าวหน้า การค้า,มินตรา,ขอให้กิจการรุ่งเรืองตลอดปี 2027 ครับ',
    'Khun Somchai,Apex Industrial Co. Ltd.,Mintra,',
  ].join('\r\n');

  const blob = new Blob(['\uFEFF' + sample], { type: 'text/csv;charset=utf-8' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = 'ngift-bulk-template.csv';
  document.body.append(a);
  a.click();
  a.remove();
  window.setTimeout(() => URL.revokeObjectURL(a.href), 30_000);
}

export function downloadBulkResultsCsv(rows: BulkGeneratedRow[]): void {
  const header = 'person,org,rep,message,card_url,short_id';
  const body = rows.map((r) =>
    [r.person, r.org, r.rep, r.customMessage, r.url, r.shortId || '']
      .map(escapeCsvCell)
      .join(','),
  );
  const blob = new Blob(['\uFEFF' + [header, ...body].join('\r\n')], {
    type: 'text/csv;charset=utf-8',
  });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `ngift-bulk-links-${new Date().toISOString().slice(0, 10)}.csv`;
  document.body.append(a);
  a.click();
  a.remove();
  window.setTimeout(() => URL.revokeObjectURL(a.href), 30_000);
}
