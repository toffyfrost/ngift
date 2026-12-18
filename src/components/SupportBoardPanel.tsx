import { useEffect, useState, type FormEvent } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  LifeBuoy,
  MessageSquareText,
  RefreshCw,
  Send,
  ShieldCheck,
} from 'lucide-react';
import type { CardLanguage } from '../types/card';
import {
  createSupportTicket,
  fetchSupportTickets,
  type SupportTicket,
  type TicketCategory,
  type TicketPriority,
  type TicketStatus,
} from '../utils/auth';

interface SupportBoardPanelProps {
  lang: CardLanguage;
}

export function SupportBoardPanel({ lang }: SupportBoardPanelProps) {
  const isEn = lang === 'en';
  const [tickets, setTickets] = useState<SupportTicket[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const [subject, setSubject] = useState('');
  const [category, setCategory] = useState<TicketCategory>('bug');
  const [priority, setPriority] = useState<TicketPriority>('normal');
  const [description, setDescription] = useState('');
  const [statusMsg, setStatusMsg] = useState('');

  const loadTickets = async () => {
    setLoading(true);
    const list = await fetchSupportTickets('mine');
    setTickets(list);
    setLoading(false);
  };

  useEffect(() => {
    void loadTickets();
  }, []);

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!subject.trim() || !description.trim()) return;
    setSubmitting(true);
    setStatusMsg('');

    const created = await createSupportTicket({
      subject: subject.trim(),
      category,
      priority,
      description: description.trim(),
    });
    setSubmitting(false);

    if (!created) {
      setStatusMsg(
        isEn
          ? 'Could not submit ticket. Please try again.'
          : 'ไม่สามารถส่งเรื่องแจ้งปัญหาได้ กรุณาลองใหม่อีกครั้ง',
      );
      return;
    }

    setTickets((prev) => [created, ...prev]);
    setSubject('');
    setDescription('');
    setCategory('bug');
    setPriority('normal');
    setStatusMsg(
      isEn
        ? `Ticket ${created.id} submitted! Our admin team will review and update its status here.`
        : `ส่งเคส ${created.id} เรียบร้อยแล้ว แอดมินจะตรวจสอบและอัปเดตสถานะให้ที่หน้านี้ครับ`,
    );
  };

  const renderStatusBadge = (status: TicketStatus) => {
    switch (status) {
      case 'open':
        return (
          <span className="inline-flex items-center gap-1 rounded-full border border-amber-400/40 bg-amber-500/15 px-2.5 py-0.5 text-[11px] font-medium text-amber-200">
            <AlertCircle className="h-3 w-3" />
            {isEn ? 'Open' : 'รอตรวจสอบ'}
          </span>
        );
      case 'in_progress':
        return (
          <span className="inline-flex items-center gap-1 rounded-full border border-sky-400/40 bg-sky-500/15 px-2.5 py-0.5 text-[11px] font-medium text-sky-200">
            <Clock className="h-3 w-3" />
            {isEn ? 'In Progress' : 'กำลังแก้ไข'}
          </span>
        );
      case 'resolved':
        return (
          <span className="inline-flex items-center gap-1 rounded-full border border-emerald-400/40 bg-emerald-500/15 px-2.5 py-0.5 text-[11px] font-medium text-emerald-300">
            <CheckCircle2 className="h-3 w-3" />
            {isEn ? 'Resolved' : 'แก้ไขแล้ว'}
          </span>
        );
      case 'closed':
        return (
          <span className="inline-flex items-center gap-1 rounded-full border border-[#4a607a] bg-[#16263b] px-2.5 py-0.5 text-[11px] font-medium text-[#9eb1c8]">
            {isEn ? 'Closed' : 'ปิดเคส'}
          </span>
        );
    }
  };

  const categoryLabel = (cat: TicketCategory) => {
    const map: Record<TicketCategory, { th: string; en: string }> = {
      bug: { th: 'แจ้งบั๊ก / ข้อผิดพลาด', en: 'Bug / Error' },
      usage: { th: 'สอบถามการใช้งาน', en: 'How-to / Usage' },
      link_share: { th: 'ลิงก์ / การแชร์ LINE', en: 'Link / LINE Share' },
      feature: { th: 'เสนอฟีเจอร์ใหม่', en: 'Feature Request' },
    };
    return isEn ? map[cat].en : map[cat].th;
  };

  return (
    <div className="mx-auto grid w-full max-w-5xl gap-6 lg:grid-cols-[minmax(320px,420px)_1fr]">
      {/* Submit Issue Form */}
      <section className="h-fit rounded-3xl border border-[#2d415b] bg-[#071324]/90 p-6 shadow-2xl backdrop-blur">
        <h2 className="flex items-center gap-2 text-lg font-semibold text-[#fff5df]">
          <LifeBuoy className="h-5 w-5 text-[#f1cb94]" />
          {isEn ? 'Report an Issue' : 'แจ้งปัญหา / ติดต่อแอดมิน'}
        </h2>
        <p className="mt-1 text-xs leading-relaxed text-[#9eb1c8]">
          {isEn
            ? 'Found a bug or need help? Submit a case below and track real-time status updates from Admin.'
            : 'พบปัญหาการใช้งานหรือต้องการให้ช่วยตรวจสอบ ส่งเคสไว้ที่นี่แล้วติดตามสถานะการแก้ไขได้แบบเรียลไทม์'}
        </p>

        <form onSubmit={(e) => void handleSubmit(e)} className="mt-4 space-y-3.5">
          <div>
            <label htmlFor="ticket-subject" className="mb-1 block text-xs font-medium text-[#dce6f5]">
              {isEn ? 'Subject' : 'หัวข้อปัญหา'}
            </label>
            <input
              id="ticket-subject"
              type="text"
              required
              maxLength={120}
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              placeholder={
                isEn ? 'e.g. Logo looks too small on LINE preview' : 'เช่น อัปโหลดไฟล์ CSV แล้วลิงก์สร้างไม่ครบ'
              }
              className="w-full rounded-xl border border-[#3a4d66] bg-[#0b1a2e] px-3.5 py-2.5 text-sm text-white placeholder-[#677d99] focus:border-[#f1cb94] focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="ticket-cat" className="mb-1 block text-xs font-medium text-[#dce6f5]">
                {isEn ? 'Category' : 'หมวดหมู่'}
              </label>
              <select
                id="ticket-cat"
                value={category}
                onChange={(e) => setCategory(e.target.value as TicketCategory)}
                className="w-full rounded-xl border border-[#3a4d66] bg-[#0b1a2e] px-3 py-2 text-xs text-white focus:border-[#f1cb94] focus:outline-none"
              >
                <option value="bug">{categoryLabel('bug')}</option>
                <option value="usage">{categoryLabel('usage')}</option>
                <option value="link_share">{categoryLabel('link_share')}</option>
                <option value="feature">{categoryLabel('feature')}</option>
              </select>
            </div>

            <div>
              <label htmlFor="ticket-prio" className="mb-1 block text-xs font-medium text-[#dce6f5]">
                {isEn ? 'Priority' : 'ความเร่งด่วน'}
              </label>
              <select
                id="ticket-prio"
                value={priority}
                onChange={(e) => setPriority(e.target.value as TicketPriority)}
                className="w-full rounded-xl border border-[#3a4d66] bg-[#0b1a2e] px-3 py-2 text-xs text-white focus:border-[#f1cb94] focus:outline-none"
              >
                <option value="normal">{isEn ? 'Normal' : 'ปกติ'}</option>
                <option value="urgent">{isEn ? 'Urgent' : 'เร่งด่วน'}</option>
              </select>
            </div>
          </div>

          <div>
            <label htmlFor="ticket-desc" className="mb-1 block text-xs font-medium text-[#dce6f5]">
              {isEn ? 'Details' : 'รายละเอียดปัญหา'}
            </label>
            <textarea
              id="ticket-desc"
              rows={4}
              required
              maxLength={1500}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder={
                isEn
                  ? 'Describe what happened, device/browser used, and steps to reproduce...'
                  : 'อธิบายอาการที่พบ อุปกรณ์หรือเบราว์เซอร์ที่ใช้ เพื่อให้แอดมินแก้ไขได้เร็วขึ้น...'
              }
              className="w-full resize-y rounded-xl border border-[#3a4d66] bg-[#0b1a2e] px-3.5 py-2.5 text-sm text-white placeholder-[#677d99] focus:border-[#f1cb94] focus:outline-none"
            />
          </div>

          {statusMsg && (
            <div className="rounded-xl border border-[#d3ac6c]/40 bg-[#13263d] px-3.5 py-2 text-xs text-[#ffe5b4]">
              {statusMsg}
            </div>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="btn-gold inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-full py-2.5 text-sm font-bold disabled:opacity-60"
          >
            <Send className="h-4 w-4" />
            {submitting
              ? isEn
                ? 'Submitting…'
                : 'กำลังส่งเคส…'
              : isEn
                ? 'Submit Support Ticket'
                : 'ส่งเรื่องแจ้งปัญหา'}
          </button>
        </form>
      </section>

      {/* Ticket Status Board */}
      <section className="rounded-3xl border border-[#2d415b] bg-[#071324]/90 p-6 shadow-2xl backdrop-blur">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h2 className="flex items-center gap-2 text-lg font-semibold text-[#fff5df]">
              <MessageSquareText className="h-5 w-5 text-[#f1cb94]" />
              {isEn ? 'My Support Cases' : 'บอร์ดติดตามสถานะเคสของคุณ'}
            </h2>
            <p className="mt-0.5 text-xs text-[#9eb1c8]">
              {isEn
                ? `${tickets.length} case(s) submitted by your account`
                : `ทั้งหมด ${tickets.length} เคสที่แจ้งจากบัญชีของคุณ`}
            </p>
          </div>

          <button
            type="button"
            disabled={loading}
            onClick={() => void loadTickets()}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-[#526c8a] px-3.5 py-1.5 text-xs font-medium text-[#dce6f5] hover:border-[#f1cb94] disabled:opacity-50"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
            {isEn ? 'Refresh' : 'อัปเดตสถานะ'}
          </button>
        </div>

        <div className="mt-4 space-y-3">
          {loading ? (
            <div className="py-10 text-center text-xs text-[#8ea3bc]">
              {isEn ? 'Loading tickets…' : 'กำลังโหลดรายการเคส…'}
            </div>
          ) : tickets.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-[#2b405c] py-12 text-center text-sm text-[#8ea3bc]">
              {isEn
                ? 'No support tickets yet. Submit a case on the left if you need help.'
                : 'ยังไม่มีรายการแจ้งปัญหา หากพบข้อขัดข้องสามารถส่งเคสจากฟอร์มด้านซ้ายได้เลยครับ'}
            </div>
          ) : (
            tickets.map((t) => (
              <article
                key={t.id}
                className="rounded-2xl border border-[#22354f] bg-[#0b1a2e] p-4 transition hover:border-[#3c5677]"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-xs font-semibold text-[#f1cb94]">{t.id}</span>
                    {renderStatusBadge(t.status)}
                    {t.priority === 'urgent' && (
                      <span className="rounded-full bg-rose-500/20 px-2 py-0.5 text-[10px] font-semibold text-rose-300">
                        {isEn ? 'URGENT' : 'เร่งด่วน'}
                      </span>
                    )}
                    <span className="rounded-full bg-[#14273e] px-2 py-0.5 text-[10px] text-[#a7bad0]">
                      {categoryLabel(t.category)}
                    </span>
                  </div>
                  <time className="text-[11px] text-[#7f95b0]">
                    {new Date(t.createdAt).toLocaleString('th-TH', {
                      dateStyle: 'short',
                      timeStyle: 'short',
                    })}
                  </time>
                </div>

                <h3 className="mt-2 text-sm font-semibold text-[#fff5df]">{t.subject}</h3>
                <p className="mt-1 whitespace-pre-line text-xs leading-relaxed text-[#c6d4e5]">
                  {t.description}
                </p>

                {t.adminNote && (
                  <div className="mt-3 rounded-xl border border-emerald-400/30 bg-emerald-950/35 p-3">
                    <div className="flex items-center gap-1.5 text-[11px] font-semibold text-emerald-300">
                      <ShieldCheck className="h-3.5 w-3.5" />
                      {isEn ? 'Admin Update' : 'อัปเดตจากแอดมิน'}
                      {t.updatedBy ? ` (${t.updatedBy})` : ''}
                    </div>
                    <p className="mt-1 whitespace-pre-line text-xs leading-relaxed text-emerald-100/90">
                      {t.adminNote}
                    </p>
                  </div>
                )}
              </article>
            ))
          )}
        </div>
      </section>
    </div>
  );
}
