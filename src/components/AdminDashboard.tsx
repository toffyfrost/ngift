import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Activity,
  AlertCircle,
  BarChart3,
  CheckCircle2,
  Clock,
  Eye,
  Layers,
  LifeBuoy,
  LogOut,
  MailCheck,
  MailWarning,
  RefreshCw,
  Search,
  Server,
  Shield,
  ShieldAlert,
  Sparkles,
  Trash2,
  UserCheck,
  UserX,
  Users,
} from 'lucide-react';
import type { CardLanguage } from '../types/card';
import {
  deleteAdminUser,
  fetchAdminDashboard,
  fetchSupportTickets,
  updateAdminUser,
  updateSupportTicketAdmin,
  type AdminDashboardData,
  type SupportTicket,
  type TeamUser,
  type TicketStatus,
} from '../utils/auth';
import { NgiftLogo } from './NgiftLogo';

interface AdminDashboardProps {
  user: TeamUser;
  lang: CardLanguage;
  onChangeLang: (lang: CardLanguage) => void;
  onLogout: () => void;
}

type AdminTab = 'overview' | 'users' | 'tickets';

export function AdminDashboard({
  user,
  lang,
  onChangeLang,
  onLogout,
}: AdminDashboardProps) {
  const isEn = lang === 'en';
  const [tab, setTab] = useState<AdminTab>('overview');
  const [dashboard, setDashboard] = useState<AdminDashboardData | null>(null);
  const [tickets, setTickets] = useState<SupportTicket[]>([]);
  const [loading, setLoading] = useState(true);
  const [userSearch, setUserSearch] = useState('');
  const [ticketFilter, setTicketFilter] = useState<'all' | TicketStatus>('all');
  const [editingNotes, setEditingNotes] = useState<Record<string, string>>({});
  const [editingStatus, setEditingStatus] = useState<Record<string, TicketStatus>>({});
  const [busyId, setBusyId] = useState<string>('');
  const [toast, setToast] = useState('');

  const loadAll = useCallback(async () => {
    setLoading(true);
    const [dashData, ticketList] = await Promise.all([
      fetchAdminDashboard(),
      fetchSupportTickets('all'),
    ]);
    setDashboard(dashData);
    setTickets(ticketList);
    setLoading(false);
  }, []);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  const filteredUsers = useMemo(() => {
    const list = dashboard?.users || [];
    const q = userSearch.trim().toLowerCase();
    if (!q) return list;
    return list.filter(
      (u) =>
        u.name.toLowerCase().includes(q) ||
        u.email.toLowerCase().includes(q) ||
        u.teamName.toLowerCase().includes(q),
    );
  }, [dashboard, userSearch]);

  const filteredTickets = useMemo(() => {
    if (ticketFilter === 'all') return tickets;
    return tickets.filter((t) => t.status === ticketFilter);
  }, [tickets, ticketFilter]);

  const handleToggleUserStatus = async (email: string, current: 'active' | 'suspended') => {
    setBusyId(email);
    const next = current === 'active' ? 'suspended' : 'active';
    const ok = await updateAdminUser({ targetEmail: email, status: next });
    setBusyId('');
    if (ok) {
      setToast(
        isEn
          ? `Updated ${email} to ${next}.`
          : `อัปเดตสถานะบัญชี ${email} เป็น ${next === 'active' ? 'ปกติ' : 'ระงับชั่วคราว'} แล้ว`,
      );
      void loadAll();
    }
  };

  const handleToggleUserRole = async (email: string, current: 'admin' | 'user') => {
    setBusyId(email);
    const next = current === 'admin' ? 'user' : 'admin';
    const ok = await updateAdminUser({ targetEmail: email, role: next });
    setBusyId('');
    if (ok) {
      setToast(
        isEn ? `Changed ${email} role to ${next}.` : `เปลี่ยนสิทธิ์ ${email} เป็น ${next} แล้ว`,
      );
      void loadAll();
    }
  };

  const handleDeleteUser = async (email: string) => {
    if (
      !window.confirm(
        isEn
          ? `Delete user ${email}? This cannot be undone.`
          : `ยืนยันการลบบัญชี ${email} ? การลบไม่สามารถกู้คืนได้`,
      )
    ) {
      return;
    }
    setBusyId(email);
    const ok = await deleteAdminUser(email);
    setBusyId('');
    if (ok) {
      setToast(isEn ? `Deleted ${email}.` : `ลบบัญชี ${email} เรียบร้อยแล้ว`);
      void loadAll();
    }
  };

  const handleSaveTicket = async (t: SupportTicket) => {
    setBusyId(t.id);
    const nextStatus = editingStatus[t.id] ?? t.status;
    const nextNote = editingNotes[t.id] !== undefined ? editingNotes[t.id] : t.adminNote;
    const updated = await updateSupportTicketAdmin({
      id: t.id,
      status: nextStatus,
      adminNote: nextNote,
    });
    setBusyId('');
    if (updated) {
      setTickets((prev) => prev.map((item) => (item.id === t.id ? updated : item)));
      setToast(
        isEn ? `Updated ticket ${t.id} (${nextStatus}).` : `อัปเดตสถานะเคส ${t.id} เรียบร้อยแล้ว`,
      );
      void fetchAdminDashboard().then((d) => {
        if (d) setDashboard(d);
      });
    }
  };

  const maxTraffic = useMemo(() => {
    const arr = dashboard?.dailyTraffic || [];
    const m = Math.max(1, ...arr.map((d) => Math.max(d.cardsCreated, d.cardViews)));
    return m;
  }, [dashboard]);

  const occasionItems = useMemo(() => {
    const occ = dashboard?.occasions || {
      newyear2027: 0,
      christmas: 0,
      cny: 0,
      thankyou: 0,
      birthday: 0,
    };
    const total = Math.max(
      1,
      occ.newyear2027 + (occ.christmas || 0) + occ.cny + occ.thankyou + occ.birthday,
    );
    return [
      {
        id: 'newyear2027',
        label: isEn ? 'New Year 2027' : 'ปีใหม่ 2027',
        count: occ.newyear2027,
        pct: Math.round((occ.newyear2027 / total) * 100),
        color: '#f1cb94',
      },
      {
        id: 'christmas',
        label: isEn ? 'Merry Christmas' : 'เมอร์รี่คริสต์มาส',
        count: occ.christmas || 0,
        pct: Math.round(((occ.christmas || 0) / total) * 100),
        color: '#dc2626',
      },
      {
        id: 'cny',
        label: isEn ? 'Chinese New Year' : 'ตรุษจีน',
        count: occ.cny,
        pct: Math.round((occ.cny / total) * 100),
        color: '#f87171',
      },
      {
        id: 'thankyou',
        label: isEn ? 'Thank You' : 'ขอบคุณลูกค้า',
        count: occ.thankyou,
        pct: Math.round((occ.thankyou / total) * 100),
        color: '#34d399',
      },
      {
        id: 'birthday',
        label: isEn ? 'Birthday' : 'วันเกิด',
        count: occ.birthday,
        pct: Math.round((occ.birthday / total) * 100),
        color: '#c084fc',
      },
    ];
  }, [dashboard, isEn]);

  return (
    <div className="min-h-svh bg-[radial-gradient(ellipse_at_top,#132842_0%,#050f1e_55%,#020812_100%)] text-[#f5efe6]">
      {/* Top Admin Control Bar */}
      <header className="sticky top-0 z-30 border-b border-[#22354f] bg-[#040d1a]/92 backdrop-blur">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-2.5">
            <NgiftLogo className="h-7 w-auto" />
            <span className="inline-flex items-center gap-1 rounded-full border border-amber-400/50 bg-amber-500/15 px-2.5 py-0.5 text-[11px] font-semibold tracking-wider text-amber-200 uppercase">
              <Shield className="h-3 w-3" />
              Admin Control Panel
            </span>
          </div>

          <nav className="flex flex-wrap items-center gap-1.5">
            {(
              [
                { id: 'overview', label: isEn ? 'Overview & Traffic' : 'ภาพรวม & Traffic', icon: BarChart3 },
                {
                  id: 'users',
                  label: isEn
                    ? `Users (${dashboard?.stats.totalUsers ?? 0})`
                    : `จัดการผู้ใช้ (${dashboard?.stats.totalUsers ?? 0})`,
                  icon: Users,
                },
                {
                  id: 'tickets',
                  label: isEn
                    ? `Tickets (${dashboard?.stats.openTickets ?? 0})`
                    : `เคสแจ้งปัญหา (${dashboard?.stats.openTickets ?? 0})`,
                  icon: LifeBuoy,
                },
              ] as const
            ).map((t) => {
              const Icon = t.icon;
              const active = tab === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setTab(t.id)}
                  className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-medium transition ${
                    active
                      ? 'bg-[#f1cb94] text-[#0c1a2e]'
                      : 'text-[#aabbcf] hover:bg-[#10233b] hover:text-white'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  {t.label}
                </button>
              );
            })}

            <a
              href="/team"
              className="rounded-full border border-[#3a4f6b] px-3 py-1.5 text-xs text-[#9eb1c8] hover:border-[#f1cb94] hover:text-white"
            >
              {isEn ? 'Team Studio' : 'หน้า Team'}
            </a>

            <button
              type="button"
              onClick={() => onChangeLang(isEn ? 'th' : 'en')}
              className="cursor-pointer rounded-full border border-[#3a4f6b] px-2.5 py-1.5 text-[11px] text-[#9eb1c8] hover:border-[#f1cb94] hover:text-white"
            >
              {isEn ? 'TH' : 'EN'}
            </button>

            <button
              type="button"
              onClick={onLogout}
              className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-[#3a4f6b] px-3 py-1.5 text-xs text-[#ffb4b4] hover:border-[#ff8e8e] hover:bg-[#3a1218]/40"
            >
              <LogOut className="h-3.5 w-3.5" />
              {isEn ? 'Sign Out' : 'ออกจากระบบ'}
            </button>
          </nav>
        </div>
      </header>

      <main className="mx-auto max-w-6xl space-y-6 px-4 py-7 sm:px-6">
        {/* Sub-header + Refresh */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-xl font-semibold text-[#fff5df]">
              {isEn ? `Welcome, ${user.name}` : `สวัสดีแอดมิน ${user.name}`}
            </h1>
            <p className="text-xs text-[#9eb1c8]">
              {user.email} · {user.teamName}
            </p>
          </div>

          <button
            type="button"
            disabled={loading}
            onClick={() => void loadAll()}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-[#526c8a] px-4 py-2 text-xs font-medium text-[#dce6f5] hover:border-[#f1cb94] disabled:opacity-50"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
            {isEn ? 'Refresh Live Data' : 'รีเฟรชข้อมูลล่าสุด'}
          </button>
        </div>

        {toast && (
          <div className="rounded-2xl border border-[#d3ac6c]/45 bg-[#12263e] px-4 py-2.5 text-xs font-medium text-[#ffe5b4]">
            {toast}
          </div>
        )}

        {/* TAB 1: OVERVIEW, CHARTS, TRAFFIC & STACK */}
        {tab === 'overview' && (
          <div className="space-y-6">
            {/* KPI Row */}
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <div className="rounded-2xl border border-[#22354f] bg-[#071324]/90 p-4">
                <div className="flex items-center gap-1.5 text-xs text-[#94a7be]">
                  <Users className="h-3.5 w-3.5 text-[#f1cb94]" />
                  {isEn ? 'Total Users' : 'สมาชิกทั้งหมด'}
                </div>
                <div className="mt-1.5 text-2xl font-bold text-[#fff5df] tabular-nums">
                  {dashboard?.stats.totalUsers ?? 0}
                </div>
                <div className="mt-1 text-[11px] text-emerald-300">
                  {isEn
                    ? `${dashboard?.stats.activeUsers ?? 0} active`
                    : `ใช้งานปกติ ${dashboard?.stats.activeUsers ?? 0}`}
                </div>
              </div>

              <div className="rounded-2xl border border-[#22354f] bg-[#071324]/90 p-4">
                <div className="flex items-center gap-1.5 text-xs text-[#94a7be]">
                  <Sparkles className="h-3.5 w-3.5 text-[#f1cb94]" />
                  {isEn ? 'Cards Created' : 'การ์ดที่สร้างทั้งหมด'}
                </div>
                <div className="mt-1.5 text-2xl font-bold text-[#f1cb94] tabular-nums">
                  {dashboard?.stats.totalCards ?? 0}
                </div>
                <div className="mt-1 text-[11px] text-[#8ea3bc]">
                  {isEn ? 'Public + Team combined' : 'รวม Public + Team'}
                </div>
              </div>

              <div className="rounded-2xl border border-[#22354f] bg-[#071324]/90 p-4">
                <div className="flex items-center gap-1.5 text-xs text-[#94a7be]">
                  <Eye className="h-3.5 w-3.5 text-emerald-300" />
                  {isEn ? 'Total Card Opens' : 'ยอดเปิดดูการ์ดรวม'}
                </div>
                <div className="mt-1.5 text-2xl font-bold text-emerald-300 tabular-nums">
                  {dashboard?.stats.totalViews ?? 0}
                </div>
                <div className="mt-1 text-[11px] text-[#8ea3bc]">
                  {isEn ? 'Live tracked views' : 'นับจากลิงก์ผู้รับจริง'}
                </div>
              </div>

              <div className="rounded-2xl border border-[#22354f] bg-[#071324]/90 p-4">
                <div className="flex items-center gap-1.5 text-xs text-[#94a7be]">
                  <LifeBuoy className="h-3.5 w-3.5 text-amber-300" />
                  {isEn ? 'Open Support Cases' : 'เคสแจ้งปัญหาที่ค้างอยู่'}
                </div>
                <div className="mt-1.5 text-2xl font-bold text-amber-200 tabular-nums">
                  {dashboard?.stats.openTickets ?? 0}
                </div>
                <div className="mt-1 text-[11px] text-[#8ea3bc]">
                  {isEn
                    ? `of ${dashboard?.stats.totalTickets ?? 0} total`
                    : `จากทั้งหมด ${dashboard?.stats.totalTickets ?? 0} เคส`}
                </div>
              </div>
            </div>

            {/* Charts Grid */}
            <div className="grid gap-6 lg:grid-cols-[1.6fr_1fr]">
              {/* 14-Day Traffic Chart */}
              <section className="rounded-3xl border border-[#22354f] bg-[#071324]/90 p-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 className="flex items-center gap-2 text-base font-semibold text-[#fff5df]">
                      <Activity className="h-4 w-4 text-[#f1cb94]" />
                      {isEn ? '14-Day Card Traffic' : 'กราฟ Traffic ย้อนหลัง 14 วัน'}
                    </h2>
                    <p className="text-xs text-[#8ea3bc]">
                      {isEn ? 'Daily cards created vs recipient opens' : 'เปรียบเทียบจำนวนการ์ดที่สร้าง กับยอดเปิดดูรายวัน'}
                    </p>
                  </div>
                  <div className="flex items-center gap-3 text-[11px]">
                    <span className="inline-flex items-center gap-1 text-[#f1cb94]">
                      <span className="h-2.5 w-2.5 rounded-sm bg-[#f1cb94]" />
                      {isEn ? 'Created' : 'สร้างการ์ด'}
                    </span>
                    <span className="inline-flex items-center gap-1 text-emerald-300">
                      <span className="h-2.5 w-2.5 rounded-sm bg-emerald-400" />
                      {isEn ? 'Views' : 'เปิดดู'}
                    </span>
                  </div>
                </div>

                <div className="mt-5 overflow-x-auto">
                  <div className="flex h-48 min-w-[460px] items-end gap-2 border-b border-[#22354f] pb-2">
                    {(dashboard?.dailyTraffic || []).map((d) => {
                      const hCreated = Math.round((d.cardsCreated / maxTraffic) * 148);
                      const hViews = Math.round((d.cardViews / maxTraffic) * 148);
                      return (
                        <div
                          key={d.date}
                          title={`${d.date}: Created ${d.cardsCreated}, Views ${d.cardViews}`}
                          className="group flex flex-1 flex-col items-center gap-1"
                        >
                          <div className="flex h-40 w-full items-end justify-center gap-1">
                            <div
                              style={{ height: `${Math.max(4, hCreated)}px` }}
                              className="w-2.5 rounded-t bg-[#f1cb94]/85 transition-all group-hover:bg-[#ffe1ac]"
                            />
                            <div
                              style={{ height: `${Math.max(4, hViews)}px` }}
                              className="w-2.5 rounded-t bg-emerald-400/80 transition-all group-hover:bg-emerald-300"
                            />
                          </div>
                          <span className="text-[10px] text-[#7f95b0] tabular-nums">
                            {d.date.slice(5)}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </section>

              {/* Occasion Theme Breakdown */}
              <section className="rounded-3xl border border-[#22354f] bg-[#071324]/90 p-5">
                <h2 className="flex items-center gap-2 text-base font-semibold text-[#fff5df]">
                  <Layers className="h-4 w-4 text-[#f1cb94]" />
                  {isEn ? 'Theme Usage Share' : 'สัดส่วนธีมการ์ดที่ใช้งาน'}
                </h2>
                <p className="text-xs text-[#8ea3bc]">
                  {isEn ? 'Distribution across 5 occasion themes' : 'แบ่งตามโอกาสพิเศษทั้ง 5 ธีม'}
                </p>

                <div className="mt-5 space-y-4">
                  {occasionItems.map((item) => (
                    <div key={item.id}>
                      <div className="mb-1 flex items-center justify-between text-xs">
                        <span className="text-[#dce6f5]">{item.label}</span>
                        <span className="font-medium text-[#fff5df] tabular-nums">
                          {item.count} ({item.pct}%)
                        </span>
                      </div>
                      <div className="h-2.5 w-full overflow-hidden rounded-full bg-[#0f2036]">
                        <div
                          style={{ width: `${Math.max(4, item.pct)}%`, backgroundColor: item.color }}
                          className="h-full rounded-full transition-all duration-500"
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            </div>

            {/* Tech Stack & Email OTP Status */}
            <section className="rounded-3xl border border-[#22354f] bg-[#071324]/90 p-5">
              <h2 className="flex items-center gap-2 text-base font-semibold text-[#fff5df]">
                <Server className="h-4 w-4 text-[#f1cb94]" />
                {isEn ? 'System Stack & Infrastructure Health' : 'สถานะระบบและ Tech Stack'}
              </h2>

              <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                <div className="rounded-2xl border border-[#1d314a] bg-[#0b1a2e] p-3.5">
                  <div className="text-[11px] text-[#8ea3bc]">Frontend Stack</div>
                  <div className="mt-1 text-xs font-medium text-[#fff5df]">
                    {dashboard?.stack.frontend || 'React 19 + Vite 6 + Tailwind v4 + Motion'}
                  </div>
                </div>

                <div className="rounded-2xl border border-[#1d314a] bg-[#0b1a2e] p-3.5">
                  <div className="text-[11px] text-[#8ea3bc]">Hosting & Runtime</div>
                  <div className="mt-1 text-xs font-medium text-[#fff5df]">
                    {dashboard?.stack.hosting || 'Netlify Edge + Functions (Node 22)'}
                  </div>
                </div>

                <div className="rounded-2xl border border-[#1d314a] bg-[#0b1a2e] p-3.5">
                  <div className="text-[11px] text-[#8ea3bc]">Data Storage</div>
                  <div className="mt-1 text-xs font-medium text-[#fff5df]">
                    {dashboard?.stack.storage || 'Netlify Blobs (Isolated Stores)'}
                  </div>
                </div>

                <div className="rounded-2xl border border-[#1d314a] bg-[#0b1a2e] p-3.5">
                  <div className="text-[11px] text-[#8ea3bc]">Email OTP Provider (Resend)</div>
                  <div className="mt-1 flex items-center gap-1.5 text-xs font-semibold">
                    {dashboard?.stack.emailConfigured ? (
                      <>
                        <MailCheck className="h-4 w-4 text-emerald-400" />
                        <span className="text-emerald-300">
                          {isEn ? 'Connected' : 'เชื่อมต่อส่งเมลจริงแล้ว'}
                        </span>
                      </>
                    ) : (
                      <>
                        <MailWarning className="h-4 w-4 text-amber-300" />
                        <span className="text-amber-200">
                          {isEn ? 'Set RESEND_API_KEY in Netlify' : 'รอใส่ RESEND_API_KEY ใน Netlify'}
                        </span>
                      </>
                    )}
                  </div>
                </div>
              </div>
            </section>
          </div>
        )}

        {/* TAB 2: USER MANAGEMENT */}
        {tab === 'users' && (
          <section className="rounded-3xl border border-[#22354f] bg-[#071324]/90 p-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="flex items-center gap-2 text-lg font-semibold text-[#fff5df]">
                  <Users className="h-5 w-5 text-[#f1cb94]" />
                  {isEn ? 'User Management' : 'จัดการสมาชิก (User Management)'}
                </h2>
                <p className="text-xs text-[#9eb1c8]">
                  {isEn
                    ? 'Manage roles, suspend/reactivate accounts, or remove users.'
                    : 'กำหนดสิทธิ์แอดมิน ระงับการใช้งานชั่วคราว หรือลบบัญชีผู้ใช้'}
                </p>
              </div>

              <div className="relative w-full sm:w-64">
                <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#7f95b0]" />
                <input
                  value={userSearch}
                  onChange={(e) => setUserSearch(e.target.value)}
                  placeholder={isEn ? 'Search name, team, email…' : 'ค้นหาชื่อ ทีม หรืออีเมล…'}
                  className="w-full rounded-xl border border-[#3a4d66] bg-[#0b1a2e] py-2 pr-3 pl-9 text-xs text-white placeholder-[#677d99] focus:border-[#f1cb94] focus:outline-none"
                />
              </div>
            </div>

            <div className="mt-4 overflow-x-auto rounded-2xl border border-[#22354f]">
              <table className="w-full text-left text-xs">
                <thead className="bg-[#0e1e33] text-[#9eb1c8]">
                  <tr>
                    <th className="px-4 py-3">{isEn ? 'User' : 'ผู้ใช้'}</th>
                    <th className="px-4 py-3">{isEn ? 'Team' : 'บริษัท / ทีม'}</th>
                    <th className="px-4 py-3">{isEn ? 'Role' : 'สิทธิ์'}</th>
                    <th className="px-4 py-3">{isEn ? 'Status' : 'สถานะ'}</th>
                    <th className="px-4 py-3">{isEn ? 'Cards' : 'การ์ด'}</th>
                    <th className="px-4 py-3 text-right">{isEn ? 'Actions' : 'จัดการ'}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#1a2c44] bg-[#081526]">
                  {filteredUsers.map((u) => {
                    const isSelf = u.email === user.email;
                    const busy = busyId === u.email;
                    return (
                      <tr key={u.id} className="hover:bg-[#0d1f35]">
                        <td className="px-4 py-3">
                          <div className="font-medium text-[#fff5df]">{u.name}</div>
                          <div className="text-[11px] text-[#8ea3bc]">{u.email}</div>
                        </td>
                        <td className="px-4 py-3 text-[#c9d6e6]">{u.teamName}</td>
                        <td className="px-4 py-3">
                          {u.role === 'admin' ? (
                            <span className="inline-flex items-center gap-1 rounded-full border border-amber-400/40 bg-amber-500/15 px-2.5 py-0.5 text-[11px] font-medium text-amber-200">
                              <Shield className="h-3 w-3" />
                              Admin
                            </span>
                          ) : (
                            <span className="rounded-full bg-[#152840] px-2.5 py-0.5 text-[11px] text-[#b4c4d8]">
                              User
                            </span>
                          )}
                        </td>
                        <td className="px-4 py-3">
                          {u.status === 'active' ? (
                            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-[11px] text-emerald-300">
                              <UserCheck className="h-3 w-3" />
                              {isEn ? 'Active' : 'ปกติ'}
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 rounded-full bg-rose-500/20 px-2.5 py-0.5 text-[11px] text-rose-300">
                              <UserX className="h-3 w-3" />
                              {isEn ? 'Suspended' : 'ถูกระงับ'}
                            </span>
                          )}
                        </td>
                        <td className="px-4 py-3 text-[#f1cb94] tabular-nums">{u.cardsCount}</td>
                        <td className="px-4 py-3 text-right">
                          {isSelf ? (
                            <span className="text-[11px] text-[#7f95b0]">
                              {isEn ? 'Current Admin' : 'บัญชีของคุณ'}
                            </span>
                          ) : (
                            <div className="inline-flex flex-wrap justify-end gap-1.5">
                              <button
                                type="button"
                                disabled={busy}
                                onClick={() => void handleToggleUserRole(u.email, u.role)}
                                className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-[#3a4f6b] px-2.5 py-1 text-[11px] text-[#dce6f5] hover:border-[#f1cb94] disabled:opacity-50"
                              >
                                <ShieldAlert className="h-3 w-3" />
                                {u.role === 'admin'
                                  ? isEn
                                    ? 'Make User'
                                    : 'ลดเป็น User'
                                  : isEn
                                    ? 'Make Admin'
                                    : 'ตั้งเป็น Admin'}
                              </button>

                              <button
                                type="button"
                                disabled={busy}
                                onClick={() => void handleToggleUserStatus(u.email, u.status)}
                                className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-[#3a4f6b] px-2.5 py-1 text-[11px] text-amber-200 hover:border-amber-300 disabled:opacity-50"
                              >
                                {u.status === 'active'
                                  ? isEn
                                    ? 'Suspend'
                                    : 'ระงับบัญชี'
                                  : isEn
                                    ? 'Activate'
                                    : 'เปิดใช้งาน'}
                              </button>

                              <button
                                type="button"
                                disabled={busy}
                                onClick={() => void handleDeleteUser(u.email)}
                                className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-rose-500/40 px-2 py-1 text-[11px] text-rose-300 hover:bg-rose-500/20 disabled:opacity-50"
                                title={isEn ? 'Delete user' : 'ลบบัญชี'}
                              >
                                <Trash2 className="h-3 w-3" />
                              </button>
                            </div>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>
        )}

        {/* TAB 3: SUPPORT TICKETS MANAGEMENT */}
        {tab === 'tickets' && (
          <section className="rounded-3xl border border-[#22354f] bg-[#071324]/90 p-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="flex items-center gap-2 text-lg font-semibold text-[#fff5df]">
                  <LifeBuoy className="h-5 w-5 text-[#f1cb94]" />
                  {isEn ? 'Support Cases & Issue Resolution' : 'จัดการเคสแจ้งปัญหาจากผู้ใช้'}
                </h2>
                <p className="text-xs text-[#9eb1c8]">
                  {isEn
                    ? 'Update status and reply to users — updates appear immediately on their Team Support Board.'
                    : 'อัปเดตสถานะและพิมพ์ข้อความตอบกลับ ผู้ใช้จะเห็นผลการแก้ไขบนบอร์ดในหน้า /team ทันที'}
                </p>
              </div>

              <div className="flex flex-wrap gap-1.5 text-xs">
                {(
                  [
                    { id: 'all', label: isEn ? 'All' : 'ทั้งหมด' },
                    { id: 'open', label: isEn ? 'Open' : 'รอตรวจสอบ' },
                    { id: 'in_progress', label: isEn ? 'In Progress' : 'กำลังแก้ไข' },
                    { id: 'resolved', label: isEn ? 'Resolved' : 'แก้ไขแล้ว' },
                    { id: 'closed', label: isEn ? 'Closed' : 'ปิดเคส' },
                  ] as const
                ).map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setTicketFilter(f.id)}
                    className={`cursor-pointer rounded-full px-3 py-1 transition ${
                      ticketFilter === f.id
                        ? 'bg-[#f1cb94] font-semibold text-[#0c1a2e]'
                        : 'border border-[#3a4f6b] text-[#aabbcf] hover:text-white'
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="mt-5 space-y-4">
              {filteredTickets.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-[#2b405c] py-12 text-center text-sm text-[#8ea3bc]">
                  {isEn ? 'No tickets in this status.' : 'ไม่มีเคสแจ้งปัญหาในสถานะนี้'}
                </div>
              ) : (
                filteredTickets.map((t) => {
                  const statusVal = editingStatus[t.id] ?? t.status;
                  const noteVal =
                    editingNotes[t.id] !== undefined ? editingNotes[t.id] : t.adminNote;
                  const busy = busyId === t.id;

                  return (
                    <article
                      key={t.id}
                      className="rounded-2xl border border-[#22354f] bg-[#0b1a2e] p-4"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-mono text-xs font-semibold text-[#f1cb94]">
                            {t.id}
                          </span>
                          {t.status === 'open' && (
                            <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/15 px-2 py-0.5 text-[11px] text-amber-200">
                              <AlertCircle className="h-3 w-3" />
                              {isEn ? 'Open' : 'รอตรวจสอบ'}
                            </span>
                          )}
                          {t.status === 'in_progress' && (
                            <span className="inline-flex items-center gap-1 rounded-full bg-sky-500/15 px-2 py-0.5 text-[11px] text-sky-200">
                              <Clock className="h-3 w-3" />
                              {isEn ? 'In Progress' : 'กำลังแก้ไข'}
                            </span>
                          )}
                          {t.status === 'resolved' && (
                            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2 py-0.5 text-[11px] text-emerald-300">
                              <CheckCircle2 className="h-3 w-3" />
                              {isEn ? 'Resolved' : 'แก้ไขแล้ว'}
                            </span>
                          )}
                          {t.priority === 'urgent' && (
                            <span className="rounded-full bg-rose-500/20 px-2 py-0.5 text-[10px] font-semibold text-rose-300">
                              {isEn ? 'URGENT' : 'เร่งด่วน'}
                            </span>
                          )}
                        </div>

                        <span className="text-[11px] text-[#8ea3bc]">
                          {t.userName} ({t.teamName}) · {t.userEmail}
                        </span>
                      </div>

                      <h3 className="mt-2 text-sm font-semibold text-[#fff5df]">{t.subject}</h3>
                      <p className="mt-1 whitespace-pre-line text-xs leading-relaxed text-[#c6d4e5]">
                        {t.description}
                      </p>

                      {/* Admin Response & Status Controls */}
                      <div className="mt-3 grid gap-2.5 border-t border-[#1e324c] pt-3 sm:grid-cols-[170px_1fr_auto]">
                        <select
                          value={statusVal}
                          onChange={(e) =>
                            setEditingStatus((prev) => ({
                              ...prev,
                              [t.id]: e.target.value as TicketStatus,
                            }))
                          }
                          className="rounded-xl border border-[#3a4d66] bg-[#071324] px-3 py-2 text-xs text-white focus:border-[#f1cb94] focus:outline-none"
                        >
                          <option value="open">{isEn ? 'Open' : 'รอตรวจสอบ'}</option>
                          <option value="in_progress">{isEn ? 'In Progress' : 'กำลังแก้ไข'}</option>
                          <option value="resolved">{isEn ? 'Resolved' : 'แก้ไขแล้ว'}</option>
                          <option value="closed">{isEn ? 'Closed' : 'ปิดเคส'}</option>
                        </select>

                        <input
                          value={noteVal}
                          onChange={(e) =>
                            setEditingNotes((prev) => ({ ...prev, [t.id]: e.target.value }))
                          }
                          placeholder={
                            isEn
                              ? 'Write admin update / resolution note for user…'
                              : 'พิมพ์ข้อความตอบกลับ / บันทึกการแก้ไขให้ผู้ใช้เห็น…'
                          }
                          className="rounded-xl border border-[#3a4d66] bg-[#071324] px-3.5 py-2 text-xs text-white placeholder-[#677d99] focus:border-[#f1cb94] focus:outline-none"
                        />

                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => void handleSaveTicket(t)}
                          className="btn-gold cursor-pointer rounded-xl px-4 py-2 text-xs font-bold disabled:opacity-50"
                        >
                          {busy
                            ? isEn
                              ? 'Saving…'
                              : 'กำลังบันทึก…'
                            : isEn
                              ? 'Update Ticket'
                              : 'อัปเดตสถานะ'}
                        </button>
                      </div>
                    </article>
                  );
                })
              )}
            </div>
          </section>
        )}
      </main>
    </div>
  );
}
