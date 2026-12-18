import { useState } from 'react';
import { CloudDownload, CloudUpload, Globe, Settings2, ShieldCheck, Sparkles } from 'lucide-react';
import type { CardData } from '../types/card';
import {
  fetchMyTeamWorkspace,
  saveMyTeamWorkspace,
  type TeamUser,
} from '../utils/auth';
import type { BrandKitPreset, TeamWorkspaceConfig } from '../utils/storage';

interface TeamSettingsPanelProps {
  user: TeamUser;
  data: CardData;
  teamConfig: TeamWorkspaceConfig;
  onUpdateTeamConfig: (patch: Partial<TeamWorkspaceConfig>) => void;
  onApplyCloudBrandKit: (kit: BrandKitPreset, customDomain?: string, enable3dTilt?: boolean) => void;
}

export function TeamSettingsPanel({
  user,
  data,
  teamConfig,
  onUpdateTeamConfig,
  onApplyCloudBrandKit,
}: TeamSettingsPanelProps) {
  const isEn = data.lang === 'en';
  const [status, setStatus] = useState('');
  const [busy, setBusy] = useState(false);

  const handleSaveToCloud = async () => {
    setBusy(true);
    setStatus('');
    const ok = await saveMyTeamWorkspace({
      customDomain: teamConfig.customDomain.trim(),
      enable3dTilt: teamConfig.enable3dTilt,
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
          ? 'Saved your private Brand Kit & settings to your account.'
          : 'บันทึก Brand Kit และการตั้งค่าขึ้นบัญชีของคุณเรียบร้อยแล้ว'
        : isEn
          ? 'Cloud sync failed. Please check your session and try again.'
          : 'ไม่สามารถบันทึกขึ้นคลาวด์ได้ กรุณาลองใหม่อีกครั้ง',
    );
  };

  const handleLoadFromCloud = async () => {
    setBusy(true);
    setStatus('');
    const workspace = await fetchMyTeamWorkspace();
    setBusy(false);
    if (!workspace || !workspace.brandKit) {
      setStatus(
        isEn
          ? 'No saved Brand Kit found in your account yet.'
          : 'ยังไม่มี Brand Kit ที่บันทึกไว้ในบัญชีนี้',
      );
      return;
    }
    onApplyCloudBrandKit(workspace.brandKit, workspace.customDomain, workspace.enable3dTilt);
    setStatus(
      isEn
        ? 'Synced your Brand Kit from your account!'
        : 'ซิงก์ Brand Kit จากบัญชีของคุณเข้าหน้า Studio เรียบร้อยแล้ว',
    );
  };

  return (
    <section className="mx-auto w-full max-w-2xl space-y-5 rounded-3xl border border-[#2d415b] bg-[#071324]/90 p-6 shadow-2xl backdrop-blur">
      <div>
        <h2 className="flex items-center gap-2 text-xl font-semibold text-[#fff5df]">
          <Settings2 className="h-5 w-5 text-[#f1cb94]" />
          {isEn ? 'Team Account & Workspace Settings' : 'ตั้งค่าบัญชีและแบรนด์องค์กร (Team Settings)'}
        </h2>
        <p className="mt-1 text-sm text-[#9eb1c8]">
          {isEn
            ? 'Your Brand Kit, custom domain, and tracking history are privately synced to your signed-in account.'
            : 'ข้อมูล Brand Kit โดเมนองค์กร และประวัติติดตามผลจะซิงก์เป็นส่วนตัวเฉพาะบัญชีที่เข้าสู่ระบบอยู่'}
        </p>
      </div>

      {/* Signed-in Account Card + Private Cloud Sync */}
      <div className="rounded-2xl border border-[#22354f] bg-[#0b1a2e] p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <div className="flex items-center gap-1.5 text-sm font-semibold text-[#fff5df]">
              <ShieldCheck className="h-4 w-4 text-[#f1cb94]" />
              {user.name} · <span className="text-[#ffe1ac]">{user.teamName}</span>
            </div>
            <div className="mt-0.5 text-xs text-[#8ea3bc]">{user.email}</div>
          </div>
          <span className="rounded-full border border-emerald-400/35 bg-emerald-500/15 px-2.5 py-0.5 text-[11px] font-medium text-emerald-300">
            {isEn ? 'Private Workspace' : 'แยกข้อมูลส่วนตัว'}
          </span>
        </div>

        <p className="mt-3 text-xs text-[#94a7be]">
          {isEn
            ? 'Save your current logo, box style, and default wishes to your private cloud workspace so they load automatically on any device.'
            : 'บันทึกโลโก้ กล่องของขวัญ และคำอวยพรมาตรฐานไว้ในบัญชีของคุณ เพื่อให้โหลดใช้อัตโนมัติได้จากทุกเครื่องโดยไม่ปะปนกับผู้อื่น'}
        </p>

        <div className="mt-3.5 flex flex-wrap gap-2">
          <button
            type="button"
            disabled={busy}
            onClick={() => {
              void handleLoadFromCloud();
            }}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-[#526c8a] px-3.5 py-2 text-xs font-medium text-[#dce6f5] hover:border-[#f1cb94] disabled:opacity-60"
          >
            <CloudDownload className="h-4 w-4" />
            {isEn ? 'Sync from Account' : 'โหลดจากบัญชี'}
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
            {isEn ? 'Save to Account' : 'บันทึกขึ้นบัญชี'}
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
