import { useState, type ChangeEvent } from 'react';
import {
  Check,
  Copy,
  Download,
  FileSpreadsheet,
  Loader2,
  MessageCircle,
  Play,
  Upload,
} from 'lucide-react';
import { OCCASION_THEMES, type CardData, type SentCardRecord } from '../types/card';
import { createShareLink, shareViaLine } from '../utils/codec';
import {
  downloadBulkResultsCsv,
  downloadSampleCsv,
  parseRecipientsCsv,
  type BulkGeneratedRow,
  type BulkRecipientRow,
} from '../utils/csv';

interface BulkCsvPanelProps {
  baseData: CardData;
  customDomain: string;
  onCardsCreated: (records: Omit<SentCardRecord, 'id' | 'createdAt'>[]) => void;
}

export function BulkCsvPanel({ baseData, customDomain, onCardsCreated }: BulkCsvPanelProps) {
  const isEn = baseData.lang === 'en';
  const theme = OCCASION_THEMES[baseData.occasion];

  const [parsedRows, setParsedRows] = useState<BulkRecipientRow[]>([]);
  const [generatedRows, setGeneratedRows] = useState<BulkGeneratedRow[]>([]);
  const [isGenerating, setIsGenerating] = useState(false);
  const [progress, setProgress] = useState({ done: 0, total: 0 });
  const [copiedIdx, setCopiedIdx] = useState<number | null>(null);
  const [errorMsg, setErrorMsg] = useState('');

  const handleFile = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setErrorMsg('');
    setGeneratedRows([]);
    try {
      const text = await file.text();
      const rows = parseRecipientsCsv(text, baseData.rep || (isEn ? 'Team' : 'ทีมงาน'));
      if (rows.length === 0) {
        setErrorMsg(
          isEn
            ? 'No valid rows found. Make sure columns include person and org.'
            : 'ไม่พบข้อมูลรายชื่อ กรุณาตรวจคอลัมน์ person และ org ในไฟล์ CSV',
        );
        setParsedRows([]);
        return;
      }
      setParsedRows(rows.slice(0, 100));
    } catch {
      setErrorMsg(isEn ? 'Could not read CSV file.' : 'อ่านไฟล์ CSV ไม่ได้ กรุณาบันทึกเป็น UTF-8 CSV');
    }
  };

  const handleGenerateAll = async () => {
    if (parsedRows.length === 0) return;
    setIsGenerating(true);
    setProgress({ done: 0, total: parsedRows.length });
    const results: BulkGeneratedRow[] = [];

    for (let i = 0; i < parsedRows.length; i++) {
      const row = parsedRows[i];
      const cardPayload: CardData = {
        ...baseData,
        person: row.person,
        org: row.org,
        rep: row.rep || baseData.rep || (isEn ? 'Team' : 'ทีมงาน'),
        greetingMode: row.customMessage ? 'custom' : baseData.greetingMode,
        customMessage: row.customMessage || baseData.customMessage,
      };
      const { url, shortId, isShort } = await createShareLink(cardPayload, customDomain);
      results.push({ ...row, url, shortId, isShort });
      setProgress({ done: i + 1, total: parsedRows.length });
    }

    setGeneratedRows(results);
    onCardsCreated(
      results.map((r) => ({
        shortId: r.shortId,
        person: r.person,
        org: r.org,
        occasion: baseData.occasion,
        url: r.url,
        views: 0,
        lastOpenedAt: null,
      })),
    );
    setIsGenerating(false);
  };

  const handleCopyRow = async (url: string, idx: number) => {
    try {
      await navigator.clipboard.writeText(url);
      setCopiedIdx(idx);
      window.setTimeout(() => setCopiedIdx(null), 1500);
    } catch {
      // Ignore
    }
  };

  return (
    <section className="mx-auto w-full max-w-4xl rounded-3xl border border-[#2d415b] bg-[#071324]/90 p-6 shadow-2xl backdrop-blur">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h2 className="flex items-center gap-2 text-xl font-semibold text-[#fff5df]">
            <FileSpreadsheet className="h-5 w-5 text-[#f1cb94]" />
            {isEn ? 'Bulk CSV Card Generator' : 'สร้างการ์ดทีละหลายรายชื่อ (Bulk CSV)'}
          </h2>
          <p className="mt-1 text-sm text-[#9eb1c8]">
            {isEn
              ? `Applies your current Studio design (${theme.labelEn}, logo, box, gloves & emoji) to up to 100 recipients at once.`
              : `ใช้ดีไซน์ปัจจุบันจากหน้า Studio (ธีม ${theme.labelTh}, โลโก้, กล่อง, ถุงมือ และอีโมจิ) สร้างลิงก์การ์ดพร้อมกันสูงสุด 100 รายชื่อ`}
          </p>
        </div>

        <button
          type="button"
          onClick={downloadSampleCsv}
          className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-[#516987] px-4 py-2 text-xs font-medium text-[#dce6f5] transition hover:border-[#f1cb94] hover:text-white"
        >
          <Download className="h-3.5 w-3.5" />
          {isEn ? 'Download CSV Template' : 'ดาวน์โหลดไฟล์ตัวอย่าง (.csv)'}
        </button>
      </div>

      {/* Upload Dropzone */}
      <label className="mt-5 flex cursor-pointer flex-col items-center justify-center rounded-2xl border border-dashed border-[#49617f] bg-[#0b1b30]/80 px-6 py-7 text-center transition hover:border-[#f1cb94]">
        <Upload className="mb-2 h-6 w-6 text-[#f1cb94]" />
        <span className="text-sm font-medium text-[#fff5df]">
          {isEn ? 'Choose a UTF-8 CSV file (person, org, rep, message)' : 'เลือกไฟล์ CSV (UTF-8) ที่มีคอลัมน์ person, org, rep, message'}
        </span>
        <span className="mt-1 text-xs text-[#8ea3bc]">
          {isEn ? 'Up to 100 rows per batch' : 'รองรับสูงสุด 100 รายชื่อต่อครั้ง'}
        </span>
        <input type="file" accept=".csv,text/csv" onChange={handleFile} className="hidden" />
      </label>

      {errorMsg && <div className="mt-3 text-sm text-[#ffb4b4]">{errorMsg}</div>}

      {/* Ready to generate bar */}
      {parsedRows.length > 0 && (
        <div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#2a3f59] bg-[#0c1d33] px-4 py-3">
          <div className="text-sm text-[#dce6f5]">
            {isEn
              ? `Loaded ${parsedRows.length} recipients ready to generate.`
              : `พบรายชื่อพร้อมสร้างทั้งหมด ${parsedRows.length} รายการ`}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {generatedRows.length > 0 && (
              <button
                type="button"
                onClick={() => downloadBulkResultsCsv(generatedRows)}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-[#d3ac6c]/60 bg-[#152a45] px-4 py-2 text-xs font-semibold text-[#ffe1ac] transition hover:border-[#f1cb94]"
              >
                <Download className="h-3.5 w-3.5" />
                {isEn ? 'Export Links CSV' : 'ดาวน์โหลดตารางลิงก์ (.csv)'}
              </button>
            )}

            <button
              type="button"
              disabled={isGenerating}
              onClick={() => {
                void handleGenerateAll();
              }}
              className="btn-gold inline-flex cursor-pointer items-center gap-2 rounded-full px-5 py-2 text-xs font-bold transition disabled:opacity-60"
            >
              {isGenerating ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  {progress.done} / {progress.total}
                </>
              ) : (
                <>
                  <Play className="h-3.5 w-3.5" />
                  {isEn ? 'Generate All Short Links' : 'สร้างลิงก์สั้นทั้งหมด'}
                </>
              )}
            </button>
          </div>
        </div>
      )}

      {/* Results / Preview Table */}
      {(generatedRows.length > 0 || parsedRows.length > 0) && (
        <div className="mt-4 overflow-x-auto rounded-2xl border border-[#22354d]">
          <table className="w-full border-collapse text-left text-xs">
            <thead className="bg-[#0d1e34] text-[#9eb2ca]">
              <tr>
                <th className="px-3.5 py-2.5 font-medium">#</th>
                <th className="px-3.5 py-2.5 font-medium">{isEn ? 'Recipient' : 'ผู้รับ'}</th>
                <th className="px-3.5 py-2.5 font-medium">{isEn ? 'Company' : 'บริษัท'}</th>
                <th className="px-3.5 py-2.5 font-medium">{isEn ? 'Sender' : 'ผู้ส่ง'}</th>
                <th className="px-3.5 py-2.5 font-medium">{isEn ? 'Action / Link' : 'ลิงก์ / แชร์'}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#1b2d44] bg-[#081526]">
              {(generatedRows.length > 0 ? generatedRows : parsedRows).map((row, idx) => {
                const gen = 'url' in row ? (row as BulkGeneratedRow) : null;
                return (
                  <tr key={idx} className="hover:bg-[#0d1f36]">
                    <td className="px-3.5 py-2.5 text-[#7f95b0]">{idx + 1}</td>
                    <td className="px-3.5 py-2.5 font-medium text-[#fff5df]">{row.person}</td>
                    <td className="px-3.5 py-2.5 text-[#cbd7e6]">{row.org}</td>
                    <td className="px-3.5 py-2.5 text-[#9eb2ca]">{row.rep}</td>
                    <td className="px-3.5 py-2.5">
                      {gen ? (
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => {
                              void handleCopyRow(gen.url, idx);
                            }}
                            className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-[#445c78] px-2.5 py-1 text-[11px] text-[#e0ecff] hover:border-[#f1cb94]"
                          >
                            {copiedIdx === idx ? (
                              <Check className="h-3 w-3 text-[#f1cb94]" />
                            ) : (
                              <Copy className="h-3 w-3" />
                            )}
                            {isEn ? 'Copy' : 'คัดลอก'}
                          </button>
                          <button
                            type="button"
                            onClick={() => shareViaLine(gen.url, baseData.lang, baseData.occasion)}
                            className="inline-flex cursor-pointer items-center gap-1 rounded-lg bg-[#07b95a] px-2.5 py-1 text-[11px] font-medium text-white hover:brightness-105"
                          >
                            <MessageCircle className="h-3 w-3" />
                            LINE
                          </button>
                        </div>
                      ) : (
                        <span className="text-[#7288a3]">
                          {isEn ? 'Pending' : 'รอสร้างลิงก์'}
                        </span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
