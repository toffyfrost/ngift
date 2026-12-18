import { useState, type FormEvent } from 'react';
import {
  ArrowLeft,
  Eye,
  EyeOff,
  KeyRound,
  Lock,
  MailCheck,
  RefreshCw,
  ShieldCheck,
  UserPlus,
} from 'lucide-react';
import type { CardLanguage } from '../types/card';
import {
  loginTeamUser,
  registerTeamUser,
  resendTeamOtp,
  verifyTeamOtp,
  type TeamUser,
} from '../utils/auth';
import { NgiftLogo } from './NgiftLogo';

interface TeamAuthGateProps {
  lang: CardLanguage;
  titleOverride?: string;
  onChangeLang: (lang: CardLanguage) => void;
  onAuthenticated: (user: TeamUser) => void;
}

export function TeamAuthGate({
  lang,
  titleOverride,
  onChangeLang,
  onAuthenticated,
}: TeamAuthGateProps) {
  const isEn = lang === 'en';
  const [tab, setTab] = useState<'login' | 'register'>('login');
  const [otpStep, setOtpStep] = useState(false);
  const [name, setName] = useState('');
  const [teamName, setTeamName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [otpCode, setOtpCode] = useState('');
  const [devOtpHint, setDevOtpHint] = useState('');
  const [infoMsg, setInfoMsg] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const mapError = (code?: string, fallback?: string): string => {
    switch (code) {
      case 'EMAIL_EXISTS':
        return isEn
          ? 'This email is already registered. Please sign in instead.'
          : 'อีเมลนี้ถูกสมัครใช้งานแล้ว กรุณาเข้าสู่ระบบแทน';
      case 'INVALID_CREDENTIALS':
        return isEn ? 'Incorrect email or password.' : 'อีเมลหรือรหัสผ่านไม่ถูกต้อง';
      case 'ACCOUNT_SUSPENDED':
        return isEn
          ? 'This account has been suspended by an administrator.'
          : 'บัญชีนี้ถูกระงับการใช้งานชั่วคราว กรุณาติดต่อผู้ดูแลระบบ';
      case 'WEAK_PASSWORD':
        return isEn
          ? 'Password must be at least 8 characters.'
          : 'รหัสผ่านต้องมีความยาวอย่างน้อย 8 ตัวอักษร';
      case 'INVALID_EMAIL':
        return isEn ? 'Please enter a valid email address.' : 'กรุณากรอกอีเมลให้ถูกต้อง';
      case 'MISSING_FIELDS':
        return isEn ? 'Please fill in all required fields.' : 'กรุณากรอกข้อมูลให้ครบทุกช่อง';
      case 'INVALID_OTP':
        return isEn
          ? 'Incorrect 6-digit OTP code. Please try again.'
          : 'รหัส OTP 6 หลักไม่ถูกต้อง กรุณาตรวจสอบอีกครั้ง';
      case 'OTP_EXPIRED':
        return isEn
          ? 'OTP has expired. Please request a new code.'
          : 'รหัส OTP หมดอายุแล้ว กรุณากดส่งรหัสใหม่';
      case 'OTP_LOCKED':
        return isEn
          ? 'Too many wrong attempts. Please register again.'
          : 'กรอกรหัสผิดเกินกำหนด กรุณาสมัครใหม่อีกครั้ง';
      case 'NETWORK_ERROR':
        return isEn
          ? 'Unable to connect to Team Auth service (available when deployed on Netlify).'
          : 'ไม่สามารถเชื่อมต่อระบบสมาชิกได้ (ระบบล็อกอินทำงานเมื่ออยู่บน Netlify)';
      default:
        return fallback || (isEn ? 'Authentication failed.' : 'ไม่สามารถดำเนินการได้ กรุณาลองใหม่');
    }
  };

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setErrorMsg('');
    setInfoMsg('');
    setBusy(true);

    if (tab === 'register' && otpStep) {
      const res = await verifyTeamOtp({ email: email.trim(), otp: otpCode.trim() });
      setBusy(false);
      if (!res.ok || !res.user) {
        setErrorMsg(mapError(res.code, res.error));
        return;
      }
      onAuthenticated(res.user);
      return;
    }

    if (tab === 'register') {
      const res = await registerTeamUser({
        name: name.trim(),
        teamName: teamName.trim(),
        email: email.trim(),
        password,
      });
      setBusy(false);
      if (!res.ok || !res.otpRequired) {
        setErrorMsg(mapError(res.code, res.error));
        return;
      }
      setOtpStep(true);
      setOtpCode('');
      setDevOtpHint(res.devOtp || '');
      setInfoMsg(
        res.emailSent
          ? isEn
            ? `We sent a 6-digit OTP to ${email.trim()}. Please check your inbox.`
            : `ส่งรหัส OTP 6 หลักไปยัง ${email.trim()} แล้ว กรุณาตรวจสอบกล่องจดหมาย (หรือ Spam)`
          : isEn
            ? 'Email provider (RESEND_API_KEY) is not configured yet on Netlify. Use the preview OTP below to complete setup.'
            : 'ยังไม่ได้ตั้งค่า RESEND_API_KEY บน Netlify จึงแสดงรหัส OTP สำหรับทดสอบด้านล่าง (เมื่อตั้งค่าแล้วจะส่งเข้าอีเมลจริงอัตโนมัติ)',
      );
      return;
    }

    const res = await loginTeamUser({
      email: email.trim(),
      password,
    });
    setBusy(false);

    if (!res.ok || !res.user) {
      setErrorMsg(mapError(res.code, res.error));
      return;
    }

    onAuthenticated(res.user);
  };

  const handleResendOtp = async () => {
    setErrorMsg('');
    setBusy(true);
    const res = await resendTeamOtp(email.trim());
    setBusy(false);
    if (!res.ok) {
      setErrorMsg(mapError(res.code, res.error));
      return;
    }
    setDevOtpHint(res.devOtp || '');
    setInfoMsg(
      res.emailSent
        ? isEn
          ? `Sent a new 6-digit OTP to ${email.trim()}.`
          : `ส่งรหัส OTP ชุดใหม่ไปยัง ${email.trim()} เรียบร้อยแล้ว`
        : isEn
          ? 'Generated a new preview OTP below.'
          : 'สร้างรหัส OTP ทดสอบชุดใหม่เรียบร้อยแล้ว',
    );
  };

  return (
    <main className="flex min-h-dvh flex-col items-center justify-center bg-[radial-gradient(ellipse_at_top,#162c47_0%,#061122_55%,#030914_100%)] px-4 py-10">
      <div className="w-full max-w-md rounded-3xl border border-[#2d415b] bg-[#071324]/92 p-7 shadow-[0_24px_70px_rgba(0,0,0,0.55)] backdrop-blur">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <NgiftLogo className="h-7 w-auto" />
            <span className="rounded-full border border-[#d3ac6c]/50 bg-[#1a2b42] px-2.5 py-0.5 text-[11px] font-semibold tracking-wider text-[#ffe1ac] uppercase">
              {titleOverride || 'Team'}
            </span>
          </div>

          <div className="flex overflow-hidden rounded-full border border-[#3a4d66] bg-[#0c1b2f] text-xs">
            <button
              type="button"
              onClick={() => onChangeLang('th')}
              className={`cursor-pointer px-2.5 py-1 font-medium transition ${
                lang === 'th' ? 'bg-[#f1cb94] text-[#0c1a2e]' : 'text-[#9eb1c8] hover:text-white'
              }`}
            >
              TH
            </button>
            <button
              type="button"
              onClick={() => onChangeLang('en')}
              className={`cursor-pointer px-2.5 py-1 font-medium transition ${
                lang === 'en' ? 'bg-[#f1cb94] text-[#0c1a2e]' : 'text-[#9eb1c8] hover:text-white'
              }`}
            >
              EN
            </button>
          </div>
        </div>

        <h1 className="mt-5 text-xl font-semibold text-[#fff5df]">
          {otpStep
            ? isEn
              ? 'Verify Email OTP'
              : 'ยืนยันรหัส OTP ทางอีเมล'
            : tab === 'login'
              ? isEn
                ? 'Sign in to Team Workspace'
                : 'เข้าสู่ระบบพื้นที่ทำงานทีม'
              : isEn
                ? 'Create your Team Account'
                : 'สมัครสมาชิก Team Workspace'}
        </h1>
        <p className="mt-1 text-xs leading-relaxed text-[#9eb1c8]">
          {otpStep
            ? isEn
              ? 'Enter the 6-digit verification code. After verification, we will send a welcome confirmation email.'
              : 'กรอกรหัส OTP 6 หลักเพื่อยืนยันอีเมล หลังยืนยันสำเร็จระบบจะส่งอีเมลขอบคุณและเปิดใช้งานบัญชีทันที'
            : isEn
              ? 'Your Brand Kit, custom logo, bulk links, and open tracking are privately isolated to your account.'
              : 'ข้อมูล Brand Kit โลโก้ ลิงก์ที่สร้าง และสถิติการเปิดการ์ดจะถูกแยกเก็บเป็นส่วนตัวเฉพาะบัญชีของคุณ'}
        </p>

        {/* Tabs */}
        {!otpStep && (
          <div className="mt-5 grid grid-cols-2 rounded-xl border border-[#22354f] bg-[#0b1a2e] p-1 text-xs font-medium">
            <button
              type="button"
              onClick={() => {
                setTab('login');
                setErrorMsg('');
                setInfoMsg('');
              }}
              className={`inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-lg py-2 transition ${
                tab === 'login'
                  ? 'bg-[#f1cb94] font-semibold text-[#0c1a2e]'
                  : 'text-[#aabbcf] hover:text-white'
              }`}
            >
              <Lock className="h-3.5 w-3.5" />
              {isEn ? 'Sign In' : 'เข้าสู่ระบบ'}
            </button>
            <button
              type="button"
              onClick={() => {
                setTab('register');
                setErrorMsg('');
                setInfoMsg('');
              }}
              className={`inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-lg py-2 transition ${
                tab === 'register'
                  ? 'bg-[#f1cb94] font-semibold text-[#0c1a2e]'
                  : 'text-[#aabbcf] hover:text-white'
              }`}
            >
              <UserPlus className="h-3.5 w-3.5" />
              {isEn ? 'Register' : 'สมัครสมาชิก'}
            </button>
          </div>
        )}

        {/* Form */}
        <form onSubmit={(e) => void handleSubmit(e)} className="mt-5 space-y-3.5">
          {otpStep ? (
            <>
              {infoMsg && (
                <div className="flex items-start gap-2 rounded-xl border border-[#d3ac6c]/40 bg-[#13263d] px-3.5 py-2.5 text-xs text-[#ffe5b4]">
                  <MailCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#f1cb94]" />
                  <span>{infoMsg}</span>
                </div>
              )}

              {devOtpHint && (
                <div className="rounded-xl border border-amber-400/40 bg-amber-500/10 px-3.5 py-2.5 text-center text-xs text-amber-200">
                  {isEn ? 'Test OTP Code:' : 'รหัส OTP สำหรับทดสอบ:'}{' '}
                  <strong className="ml-1 font-mono text-base tracking-[0.25em] text-amber-100">
                    {devOtpHint}
                  </strong>
                </div>
              )}

              <div>
                <label htmlFor="auth-otp" className="mb-1 block text-xs font-medium text-[#dce6f5]">
                  {isEn ? '6-Digit OTP Code' : 'รหัสยืนยัน OTP 6 หลัก'}
                </label>
                <div className="relative">
                  <KeyRound className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#8ea3bc]" />
                  <input
                    id="auth-otp"
                    type="text"
                    inputMode="numeric"
                    pattern="[0-9]{6}"
                    maxLength={6}
                    required
                    autoFocus
                    value={otpCode}
                    onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                    placeholder="000000"
                    className="w-full rounded-xl border border-[#3a4d66] bg-[#0b1a2e] py-3 pr-4 pl-10 text-center font-mono text-xl tracking-[0.4em] text-[#ffe1ac] placeholder-[#4a607a] focus:border-[#f1cb94] focus:outline-none"
                  />
                </div>
              </div>

              <div className="flex items-center justify-between text-xs">
                <button
                  type="button"
                  onClick={() => {
                    setOtpStep(false);
                    setErrorMsg('');
                    setInfoMsg('');
                    setDevOtpHint('');
                  }}
                  className="cursor-pointer text-[#9eb1c8] hover:text-white"
                >
                  ‹ {isEn ? 'Edit email' : 'แก้ไขอีเมล'}
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => void handleResendOtp()}
                  className="inline-flex cursor-pointer items-center gap-1 text-[#f1cb94] hover:text-white disabled:opacity-50"
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                  {isEn ? 'Resend OTP' : 'ส่งรหัส OTP อีกครั้ง'}
                </button>
              </div>
            </>
          ) : (
            <>
              {tab === 'register' && (
                <>
                  <div>
                    <label htmlFor="auth-name" className="mb-1 block text-xs font-medium text-[#dce6f5]">
                      {isEn ? 'Your Name' : 'ชื่อ-นามสกุล'}
                    </label>
                    <input
                      id="auth-name"
                      type="text"
                      required
                      maxLength={60}
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder={isEn ? 'e.g. Mintra S.' : 'เช่น มินตรา'}
                      className="w-full rounded-xl border border-[#3a4d66] bg-[#0b1a2e] px-3.5 py-2.5 text-sm text-white placeholder-[#677d99] focus:border-[#f1cb94] focus:outline-none"
                    />
                  </div>

                  <div>
                    <label htmlFor="auth-team" className="mb-1 block text-xs font-medium text-[#dce6f5]">
                      {isEn ? 'Company / Team Name' : 'ชื่อบริษัท / ทีม'}
                    </label>
                    <input
                      id="auth-team"
                      type="text"
                      required
                      maxLength={80}
                      value={teamName}
                      onChange={(e) => setTeamName(e.target.value)}
                      placeholder={isEn ? 'e.g. Sales Team' : 'เช่น ทีมขายองค์กร'}
                      className="w-full rounded-xl border border-[#3a4d66] bg-[#0b1a2e] px-3.5 py-2.5 text-sm text-white placeholder-[#677d99] focus:border-[#f1cb94] focus:outline-none"
                    />
                  </div>
                </>
              )}

              <div>
                <label htmlFor="auth-email" className="mb-1 block text-xs font-medium text-[#dce6f5]">
                  {isEn ? 'Work Email' : 'อีเมล'}
                </label>
                <input
                  id="auth-email"
                  type="email"
                  required
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@company.com"
                  className="w-full rounded-xl border border-[#3a4d66] bg-[#0b1a2e] px-3.5 py-2.5 text-sm text-white placeholder-[#677d99] focus:border-[#f1cb94] focus:outline-none"
                />
              </div>

              <div>
                <label htmlFor="auth-password" className="mb-1 block text-xs font-medium text-[#dce6f5]">
                  {isEn ? 'Password' : 'รหัสผ่าน'}
                </label>
                <div className="relative">
                  <input
                    id="auth-password"
                    type={showPassword ? 'text' : 'password'}
                    required
                    minLength={8}
                    maxLength={128}
                    autoComplete={tab === 'register' ? 'new-password' : 'current-password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder={isEn ? 'At least 8 characters' : 'อย่างน้อย 8 ตัวอักษร'}
                    className="w-full rounded-xl border border-[#3a4d66] bg-[#0b1a2e] py-2.5 pr-10 pl-3.5 text-sm text-white placeholder-[#677d99] focus:border-[#f1cb94] focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="absolute top-1/2 right-3 -translate-y-1/2 cursor-pointer text-[#8ea3bc] hover:text-white"
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>
            </>
          )}

          {errorMsg && (
            <div
              role="alert"
              className="rounded-xl border border-[#ff8e8e]/40 bg-[#3a1218]/60 px-3.5 py-2 text-xs text-[#ffd0d0]"
            >
              {errorMsg}
            </div>
          )}

          <button
            type="submit"
            disabled={busy}
            className="btn-gold mt-2 w-full cursor-pointer rounded-full py-3 text-sm font-bold transition active:scale-[0.98] disabled:opacity-60"
          >
            {busy
              ? isEn
                ? 'Please wait…'
                : 'กำลังดำเนินการ…'
              : otpStep
                ? isEn
                  ? 'Verify OTP & Complete Registration'
                  : 'ยืนยัน OTP และเปิดใช้งานบัญชี'
                : tab === 'register'
                  ? isEn
                    ? 'Send Verification OTP'
                    : 'ส่งรหัส OTP ยืนยันอีเมล'
                  : isEn
                    ? 'Sign In'
                    : 'เข้าสู่ระบบ'}
          </button>
        </form>

        {/* Security Note & Public Link */}
        <div className="mt-5 flex items-start gap-2 rounded-xl border border-[#1f334d] bg-[#0a182a] px-3 py-2.5 text-[11px] leading-relaxed text-[#94a7be]">
          <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#f1cb94]" />
          <span>
            {isEn
              ? 'Email OTP verification + salted scrypt password hashing & HttpOnly session cookies.'
              : 'ยืนยันตัวตนด้วย Email OTP + เข้ารหัสรหัสผ่าน scrypt และ HttpOnly Session Cookie'}
          </span>
        </div>

        <div className="mt-4 text-center">
          <a
            href="/"
            className="inline-flex items-center gap-1.5 text-xs text-[#9eb1c8] transition hover:text-[#ffe1ac]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            {isEn ? 'Use Public Version without signing in' : 'ใช้งานหน้า Public โดยไม่ต้องเข้าสู่ระบบ'}
          </a>
        </div>
      </div>
    </main>
  );
}
