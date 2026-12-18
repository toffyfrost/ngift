import { useState } from 'react';
import { CloudDownload, CloudUpload, Globe, Settings2, Sparkles } from 'lucide-react';
import type { CardData } from '../types/card';
import { fetchTeamPreset, saveTeamPreset } from '../utils/codec';
import type { BrandKitPreset, TeamWorkspaceConfig } from '../utils/storage';

interface TeamSettingsPanelProps {
  data: CardData;
  teamConfig: TeamWorkspaceConfig;
  onUpdateTeamConfig: (patch: Partial<TeamWorkspaceConfig>) => void;
  onApplyCloudBrandKit: (kit: BrandKitPreset, customDomain?: string) => void;
}

export function TeamSettingsPanel({
  data,
  teamConfig,
  onUpdateTeamConfig,
  onApplyCloudBrandKit,
}: TeamSettingsPanelProps) {
  const isEn = data.lang === 'en';
  const [status, setStatus] = useState('');
  const [busy, setBusy] = useState(false);

  const handleSaveToCloud = async () => {
    const code = teamConfig.teamCode.trim().toUpperCase();
    if (!/^[A-Z0-9_-]{3,32}$/.test(code)) {
      setStatus(
        isEn
          ? 'Team code must be 3–32 letters, numbers, - or _.'
          : 'รหัสทีมต้องเป็นตัวอักษรอังกฤษ/ตัวเลข 3–32 ตัว (เช่น GLOVETEX2027)',
      );
      return;
    }

    setBusy(true);
    setStatus('');
    const ok = await saveTeamPreset({
      code,
      customDomain: teamConfig.customDomain.trim(),
      brandKit: {
        rep: data.rep,
        occasion: data.occasion,
        design: data.design,
        greetingMode: data.greetingMode,
        customMessage: data.customMessage,
      },
    });
    setBusy(false);
    setStatus(
      ok
        ? isEn
          ? `Saved Team Brand Kit to cloud under code "${code}".`
          : `บันทึก Brand Kit ของทีมขึ้นคลาวด์ด้วยรหัส "${code}" เรียบร้อยแล้ว`
        : isEn
          ? 'Cloud sync works when deployed on Netlify.'
          : 'การซิงก์ขึ้นคลาวด์จะทำงานเมื่ออยู่บน Netlify (ไม่สามารถเชื่อมต่อ /api/team ได้)',
    );
  };

  const handleLoadFromCloud = async () => {
    const code = teamConfig.teamCode.trim().toUpperCase();
    if (!code) return;
    setBusy(true);
    setStatus('');
    const preset = await fetchTeamPreset(code);
    setBusy(false);
    if (!preset) {
      setStatus(
        isEn
          ? `No Team Brand Kit found for code "${code}".`
          : `ไม่พบ Brand Kit สำหรับรหัสทีม "${code}"`,
      );
      return;
    }
    onApplyCloudBrandKit(preset.brandKit, preset.customDomain);
    setStatus(
      isEn
        ? `Loaded Team Brand Kit "${code}" into your Studio!`
        : `โหลด Brand Kit ของทีม "${code}" เข้าหน้า Studio เรียบร้อยแล้ว`,
    );
  };

  return (
    <section className="mx-auto w-full max-w-2xl space-y-5 rounded-3xl border border-[#2d415b] bg-[#071324]/90 p-6 shadow-2xl backdrop-blur">
      <div>
        <h2 className="flex items-center gap-2 text-xl font-semibold text-[#fff5df]">
          <Settings2 className="h-5 w-5 text-[#f1cb94]" />
          {isEn ? 'Team Workspace & Enterprise Settings' : 'ตั้งค่าทีมและแบรนด์องค์กร (Team Settings)'}
        </h2>
        <p className="mt-1 text-sm text-[#9eb1c8]">
          {isEn
            ? 'Share one Brand Kit across your entire sales team, configure custom domains, and enable premium 3D card effects.'
            : 'แชร์ชุด Brand Kit ร่วมกันทั้งทีมขาย ตั้งค่าโดเมนองค์กร และเปิดเอฟเฟกต์การ์ด 3D'}
        </p>
      </div>

      {/* Team Cloud Brand Kit Sync */}
      <div className="rounded-2xl border border-[#22354f] bg-[#0b1a2e] p-4">
        <label htmlFor="teamCode" className="block text-sm font-medium text-[#fff5df]">
          {isEn ? 'Team Sync Code (Shared Brand Kit)' : 'รหัสทีม (Team Code สำหรับซิงก์ Brand Kit ร่วมกัน)'}
        </label>
        <p className="mt-0.5 text-xs text-[#8ea3bc]">
          {isEn
            ? 'Save your current logo, box style, and default wishes to Netlify Blobs so teammates can load them with one code.'
            : 'บันทึกโลโก้ กล่องของขวัญ และคำอวยพรมาตรฐานไว้บน Netlify Blobs เพื่อให้ทีมงานคนอื่นกรอกรหัสเดียวกันแล้วโหลดใช้ได้ทันที'}
        </p>

        <div className="mt-3 flex flex-wrap gap-2">
          <input
            id="teamCode"
            value={teamConfig.teamCode}
            onChange={(e) => onUpdateTeamConfig({ teamCode: e.target.value.toUpperCase() })}
            placeholder="e.g. GLOVETEX-2027"
            className="min-w-[200px] flex-1 rounded-xl border border-[#3a4d66] bg-[#071324] px-3.5 py-2 text-sm uppercase text-white placeholder-[#677d99] focus:border-[#f1cb94] focus:outline-none"
          />

          <button
            type="button"
            disabled={busy}
            onClick={() => {
              void handleLoadFromCloud();
            }}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-[#526c8a] px-3.5 py-2 text-xs font-medium text-[#dce6f5] hover:border-[#f1cb94] disabled:opacity-60"
          >
            <CloudDownload className="h-4 w-4" />
            {isEn ? 'Load Team Kit' : 'โหลดชุดทีม'}
          </button>

          <button
            type="button"
            disabled={busy}
            onClick={() => {
              void handleSaveToCloud();
            }}
            className="btn-gold inline-flex cursor-pointer items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold disabled:opacity-60"
          >
            <CloudUpload className="h-4 w-4" />
            {isEn ? 'Save to Team' : 'บันทึกขึ้นทีม'}
          </button>
        </div>

        {status && <div className="mt-2.5 text-xs font-medium text-[#ffe1a4]">{status}</div>}
      </div>

      {/* Custom Domain Override */}
      <div className="rounded-2xl border border-[#22354f] bg-[#0b1a2e] p-4">
        <label htmlFor="customDomain" className="flex items-center gap-1.5 text-sm font-medium text-[#fff5df]">
          <Globe className="h-4 w-4 text-[#f1cb94]" />
          {isEn ? 'Custom Share Domain (Optional)' : 'Custom Domain สำหรับลิงก์ที่สร้าง (ไม่บังคับ)'}
        </label>
        <p className="mt-0.5 text-xs text-[#8ea3bc]">
          {isEn
            ? 'Leave blank to use your current Netlify domain, or enter your custom HTTPS domain connected to Netlify.'
            : 'เว้นว่างไว้เพื่อใช้โดเมน Netlify ปัจจุบัน หรือระบุโดเมน HTTPS ขององค์กรที่ผูกไว้กับ Netlify'}
        </p>
        <input
          id="customDomain"
          type="url"
          value={teamConfig.customDomain}
          onChange={(e) => onUpdateTeamConfig({ customDomain: e.target.value })}
          placeholder="https://..."
          className="mt-2.5 w-full rounded-xl border border-[#3a4d66] bg-[#071324] px-3.5 py-2 text-sm text-white placeholder-[#677d99] focus:border-[#f1cb94] focus:outline-none"
        />
      </div>

      {/* Premium 3D Tilt Toggle */}
      <div className="flex items-center justify-between gap-4 rounded-2xl border border-[#22354f] bg-[#0b1a2e] p-4">
        <div>
          <div className="flex items-center gap-1.5 text-sm font-medium text-[#fff5df]">
            <Sparkles className="h-4 w-4 text-[#f1cb94]" />
            {isEn ? '3D Interactive Card Tilt' : 'เอฟเฟกต์เอียงการ์ด 3 มิติ (3D Interactive Tilt)'}
          </div>
          <p className="mt-0.5 text-xs text-[#8ea3bc]">
            {isEn
              ? 'Adds smooth 3D perspective tilt when hovering over the card preview.'
              : 'เพิ่มมิติการเอียงการ์ดแบบ 3D นุ่มนวลเมื่อเลื่อนเมาส์บนหน้าการ์ด'}
          </p>
        </div>

        <input
          type="checkbox"
          checked={teamConfig.enable3dTilt}
          onChange={(e) => onUpdateTeamConfig({ enable3dTilt: e.target.checked })}
          className="h-5 w-5 cursor-pointer accent-[#f1cb94]"
        />
      </div>
    </section>
  );
}
