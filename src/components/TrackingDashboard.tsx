import { useMemo, useState } from 'react';
import {
  BarChart3,
  Check,
  Copy,
  ExternalLink,
  Eye,
  RefreshCw,
  Search,
  Trash2,
} from 'lucide-react';
import { OCCASION_THEMES, type CardLanguage, type SentCardRecord } from '../types/card';

interface TrackingDashboardProps {
  lang: CardLanguage;
  records: SentCardRecord[];
  isRefreshing: boolean;
  onRefreshStats: () => void;
  onClearAll: () => void;
}

export function TrackingDashboard({
  lang,
  records,
  isRefreshing,
  onRefreshStats,
  onClearAll,
}: TrackingDashboardProps) {
  const isEn = lang === 'en';
  const [query, setQuery] = useState('');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return records;
    return records.filter(
      (r) => r.person.toLowerCase().includes(q) || r.org.toLowerCase().includes(q),
    );
  }, [records, query]);

  const totalSent = records.length;
  const openedCount = records.filter((r) => (r.views || 0) > 0).length;
  const totalViews = records.reduce((sum, r) => sum + (r.views || 0), 0);
  const openRate = totalSent > 0 ? Math.round((openedCount / totalSent) * 100) : 0;

  const handleCopy = async (record: SentCardRecord) => {
    try {
      await navigator.clipboard.writeText(record.url);
      setCopiedId(record.id);
      window.setTimeout(() => setCopiedId(null), 1500);
    } catch {
      // Ignore
    }
  };

  return (
    <section className="mx-auto w-full max-w-4xl rounded-3xl border border-[#2d415b] bg-[#071324]/90 p-6 shadow-2xl backdrop-blur">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h2 className="flex items-center gap-2 text-xl font-semibold text-[#fff5df]">
            <BarChart3 className="h-5 w-5 text-[#f1cb94]" />
            {isEn ? 'Open Tracking & Sent History' : 'ติดตามการเปิดการ์ด (Open Tracking)'}
          </h2>
          <p className="mt-1 text-sm text-[#9eb1c8]">
            {isEn
              ? 'Live open counts tracked automatically via Netlify Blobs whenever a recipient opens a short link.'
              : 'นับยอดเปิดการ์ดอัตโนมัติผ่าน Netlify Blobs ทุกครั้งที่ผู้รับกดเปิดลิงก์สั้น'}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={isRefreshing || records.length === 0}
            onClick={onRefreshStats}
            className="btn-gold inline-flex cursor-pointer items-center gap-1.5 rounded-full px-4 py-2 text-xs font-bold transition disabled:opacity-60"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${isRefreshing ? 'animate-spin' : ''}`} />
            {isEn ? 'Refresh Stats' : 'อัปเดตสถิติล่าสุด'}
          </button>

          {records.length > 0 && (
            <button
              type="button"
              onClick={onClearAll}
              className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-[#425973] px-3 py-2 text-xs text-[#9eb1c8] hover:border-[#ff9f9f] hover:text-[#ffb4b4]"
            >
              <Trash2 className="h-3.5 w-3.5" />
              {isEn ? 'Clear' : 'ล้างประวัติ'}
            </button>
          )}
        </div>
      </div>

      {/* KPI Row */}
      <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="rounded-2xl border border-[#22354f] bg-[#0b1a2e] p-4">
          <div className="text-xs text-[#8ea3bc]">{isEn ? 'Cards Created' : 'การ์ดที่สร้าง'}</div>
          <div className="mt-1 text-2xl font-semibold text-[#fff5df] tabular-nums">{totalSent}</div>
        </div>
        <div className="rounded-2xl border border-[#22354f] bg-[#0b1a2e] p-4">
          <div className="text-xs text-[#8ea3bc]">{isEn ? 'Opened' : 'เปิดอ่านแล้ว'}</div>
          <div className="mt-1 text-2xl font-semibold text-[#7ae5a8] tabular-nums">{openedCount}</div>
        </div>
        <div className="rounded-2xl border border-[#22354f] bg-[#0b1a2e] p-4">
          <div className="text-xs text-[#8ea3bc]">{isEn ? 'Open Rate' : 'อัตราการเปิด'}</div>
          <div className="mt-1 text-2xl font-semibold text-[#f1cb94] tabular-nums">{openRate}%</div>
        </div>
        <div className="rounded-2xl border border-[#22354f] bg-[#0b1a2e] p-4">
          <div className="text-xs text-[#8ea3bc]">{isEn ? 'Total Views' : 'ยอดเปิดทั้งหมด'}</div>
          <div className="mt-1 text-2xl font-semibold text-[#dce6f5] tabular-nums">{totalViews}</div>
        </div>
      </div>

      {/* Search */}
      {records.length > 0 && (
        <div className="relative mt-4">
          <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#6f86a1]" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={isEn ? 'Search by recipient or company…' : 'ค้นหาชื่อผู้รับหรือบริษัท…'}
            className="w-full rounded-xl border border-[#344862] bg-[#0b1a2e] py-2 pr-4 pl-10 text-sm text-white placeholder-[#6f86a1] focus:border-[#f1cb94] focus:outline-none"
          />
        </div>
      )}

      {/* Table */}
      {filtered.length === 0 ? (
        <div className="mt-6 rounded-2xl border border-[#1f3149] bg-[#091627] py-10 text-center text-sm text-[#8ea3bc]">
          {records.length === 0
            ? isEn
              ? 'No cards created yet. Create a link in Card Studio or Bulk CSV to start tracking.'
              : 'ยังไม่มีประวัติการสร้างลิงก์ เริ่มสร้างการ์ดในหน้า Studio หรือ Bulk CSV เพื่อติดตามสถานะการเปิด'
            : isEn
              ? 'No matching recipients found.'
              : 'ไม่พบรายชื่อที่ค้นหา'}
        </div>
      ) : (
        <div className="mt-4 overflow-x-auto rounded-2xl border border-[#22354d]">
          <table className="w-full border-collapse text-left text-xs">
            <thead className="bg-[#0d1e34] text-[#9eb2ca]">
              <tr>
                <th className="px-3.5 py-2.5 font-medium">{isEn ? 'Recipient' : 'ผู้รับ / บริษัท'}</th>
                <th className="px-3.5 py-2.5 font-medium">{isEn ? 'Occasion' : 'โอกาส'}</th>
                <th className="px-3.5 py-2.5 font-medium">{isEn ? 'Status' : 'สถานะการเปิด'}</th>
                <th className="px-3.5 py-2.5 font-medium">{isEn ? 'Actions' : 'จัดการ'}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#1b2d44] bg-[#081526]">
              {filtered.map((item) => {
                const occ = OCCASION_THEMES[item.occasion] ?? OCCASION_THEMES.newyear2027;
                const views = item.views || 0;
                return (
                  <tr key={item.id} className="hover:bg-[#0d1f36]">
                    <td className="px-3.5 py-2.5">
                      <div className="font-medium text-[#fff5df]">{item.person}</div>
                      <div className="text-[11px] text-[#8ea3bc]">{item.org}</div>
                    </td>
                    <td className="px-3.5 py-2.5 text-[#cbd7e6]">
                      {isEn ? occ.labelEn : occ.labelTh}
                    </td>
                    <td className="px-3.5 py-2.5">
                      {!item.shortId ? (
                        <span className="inline-flex rounded-full bg-[#1a2b42] px-2.5 py-0.5 text-[11px] text-[#8ea3bc]">
                          {isEn ? 'Hash link' : 'ลิงก์ทั่วไป'}
                        </span>
                      ) : views > 0 ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-[#0d3b26] px-2.5 py-0.5 text-[11px] font-medium text-[#7ae5a8]">
                          <Eye className="h-3 w-3" />
                          {isEn ? `Opened (${views})` : `เปิดแล้ว ${views} ครั้ง`}
                        </span>
                      ) : (
                        <span className="inline-flex rounded-full bg-[#243142] px-2.5 py-0.5 text-[11px] text-[#a3b5ca]">
                          {isEn ? 'Unopened' : 'ยังไม่เปิด'}
                        </span>
                      )}
                    </td>
                    <td className="px-3.5 py-2.5">
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            void handleCopy(item);
                          }}
                          className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-[#445c78] px-2.5 py-1 text-[11px] text-[#e0ecff] hover:border-[#f1cb94]"
                        >
                          {copiedId === item.id ? (
                            <Check className="h-3 w-3 text-[#f1cb94]" />
                          ) : (
                            <Copy className="h-3 w-3" />
                          )}
                          {isEn ? 'Copy' : 'คัดลอก'}
                        </button>
                        <a
                          href={item.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center rounded-lg border border-[#445c78] p-1 text-[#dce6f5] hover:border-[#f1cb94]"
                        >
                          <ExternalLink className="h-3.5 w-3.5" />
                        </a>
                      </div>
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
