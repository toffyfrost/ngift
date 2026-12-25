import { useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import {
  BookmarkCheck,
  Check,
  ChevronDown,
  Clock,
  Copy,
  Download,
  ExternalLink,
  Eye,
  MessageCircle,
  RotateCcw,
  SlidersHorizontal,
  Trash2,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import {
  BOX_OPTIONS,
  COPY,
  FIELD_LIMITS,
  HAND_OPTIONS,
  MASCOT_ICONS,
  OCCASION_LIST,
  OCCASION_THEMES,
  type CardData,
  type CardDesign,
  type CardLanguage,
  type SentCardRecord,
} from '../types/card';
import { processLogoFile } from '../utils/designArt';
import { NgiftLogo } from './NgiftLogo';
import { VoiceRecorder } from './VoiceRecorder';

interface CardEditorProps {
  mode: 'public' | 'team';
  data: CardData;
  statusMsg: string;
  manualUrl: string;
  isCreatingLink: boolean;
  isSavingPng: boolean;
  hasBrandKit: boolean;
  recentCards: SentCardRecord[];
  onChange: (patch: Partial<CardData>) => void;
  onDesignChange: (patch: Partial<CardDesign>) => void;
  onStatusMsg: (msg: string) => void;
  onSaveBrandKit: () => void;
  onClearBrandKit: () => void;
  onCopyRecentUrl: (url: string) => void;
  onClearRecentCards: () => void;
  onPreview: () => void;
  onCopyLink: () => void;
  onShareLine: () => void;
  onSavePng: () => void;
}

export function CardEditor({
  mode,
  data,
  statusMsg,
  manualUrl,
  isCreatingLink,
  isSavingPng,
  hasBrandKit,
  recentCards,
  onChange,
  onDesignChange,
  onStatusMsg,
  onSaveBrandKit,
  onClearBrandKit,
  onCopyRecentUrl,
  onClearRecentCards,
  onPreview,
  onCopyLink,
  onShareLine,
  onSavePng,
}: CardEditorProps) {
  const copy = COPY[data.lang];
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const lastOrgRef = useRef<string>(data.org);
  const [showOrg, setShowOrg] = useState<boolean>(true);
  const [customizeOpen, setCustomizeOpen] = useState(true);
  const [recentOpen, setRecentOpen] = useState(false);
  const [isProcessingLogo, setIsProcessingLogo] = useState(false);
  const [justCopied, setJustCopied] = useState(false);

  const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (isProcessingLogo) return;
    if (!e.currentTarget.reportValidity()) return;
    onPreview();
  };

  const handleCopyClick = () => {
    onCopyLink();
    setJustCopied(true);
    window.setTimeout(() => setJustCopied(false), 1800);
  };

  const setLang = (lang: CardLanguage) => {
    onChange({ lang });
  };

  const handleLogoUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setIsProcessingLogo(true);
    onStatusMsg('');
    try {
      const dataUrl = await processLogoFile(file);
      onDesignChange({ logo: dataUrl });
    } catch {
      e.target.value = '';
      onStatusMsg(copy.logoErrorMsg);
    } finally {
      setIsProcessingLogo(false);
    }
  };

  const handleRemoveLogo = () => {
    if (fileInputRef.current) fileInputRef.current.value = '';
    onDesignChange({ logo: '' });
  };

  return (
    <form
      id="card-editor-form"
      onSubmit={handleSubmit}
      className="w-full max-w-[440px] text-left"
    >
      <div className="flex items-center justify-between gap-4">
        <NgiftLogo className="h-10 w-auto" />

        {/* TH / EN language segmented pill */}
        <div
          role="group"
          aria-label="Card language"
          className="inline-flex rounded-full border border-[#344862] bg-[#081526] p-1 text-xs font-medium"
        >
          {(['th', 'en'] as const).map((lang) => {
            const active = data.lang === lang;
            return (
              <button
                key={lang}
                type="button"
                onClick={() => setLang(lang)}
                className={`cursor-pointer rounded-full px-3 py-1 transition ${
                  active ? 'bg-[#f1cb94] text-[#0c1a2e]' : 'text-[#aabbcf] hover:text-white'
                }`}
              >
                {lang.toUpperCase()}
              </button>
            );
          })}
        </div>
      </div>

      <h1 className="mt-6 mb-2 text-[clamp(26px,3vw,34px)] leading-tight font-semibold tracking-tight text-[#fff5df]">
        {copy.editorHeading}
      </h1>
      <p className="mb-5 text-[15px] leading-relaxed text-[#aabbcf]">{copy.editorSubheading}</p>

      {/* Occasion / Theme Pills */}
      <div className="mb-4">
        <div className="mb-2 text-sm text-[#dce6f5]">{copy.occasionLabel}</div>
        <div role="group" aria-label={copy.occasionLabel} className="grid grid-cols-2 gap-2">
          {OCCASION_LIST.map((occ) => {
            const theme = OCCASION_THEMES[occ];
            const active = data.occasion === occ;
            return (
              <button
                key={occ}
                type="button"
                aria-pressed={active}
                onClick={() => onChange({ occasion: occ })}
                className={`cursor-pointer rounded-xl border px-3 py-2 text-left text-xs font-medium transition ${
                  active
                    ? 'border-[#f1cb94] bg-[#f1cb94]/15 text-[#fff5df]'
                    : 'border-[#33465f] bg-[#0a182a]/85 text-[#aabbcf] hover:border-[#6a7f9a] hover:text-white'
                }`}
              >
                {data.lang === 'en' ? theme.labelEn : theme.labelTh}
              </button>
            );
          })}
        </div>
      </div>

      {/* Core Fields */}
      <div className="space-y-3.5">
        <div>
          <label htmlFor="person" className="mb-1.5 block text-sm text-[#dce6f5]">
            {copy.personLabel}
          </label>
          <input
            id="person"
            required
            maxLength={FIELD_LIMITS.person}
            value={data.person}
            onChange={(e) => onChange({ person: e.target.value })}
            placeholder={copy.personPlaceholder}
            className="w-full rounded-[11px] border border-[#3a4d66] bg-[#0a182a] px-4 py-2.5 text-white placeholder-[#677d99] transition focus:border-[#ebc081] focus:outline-none focus:ring-2 focus:ring-[#ebc081]/35"
          />
        </div>

        <div>
          <div className="mb-1.5 flex items-center justify-between gap-2">
            <label htmlFor="org" className="text-sm text-[#dce6f5]">
              {copy.orgLabel}{' '}
              <span className="text-xs text-[#7f95b0]">
                {data.lang === 'en' ? '(optional)' : '(ไม่บังคับ)'}
              </span>
            </label>
            <button
              type="button"
              role="switch"
              aria-checked={showOrg}
              onClick={() => {
                if (showOrg) {
                  if (data.org.trim()) lastOrgRef.current = data.org;
                  setShowOrg(false);
                  onChange({ org: '' });
                } else {
                  setShowOrg(true);
                  if (!data.org && lastOrgRef.current) {
                    onChange({ org: lastOrgRef.current });
                  }
                }
              }}
              className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-medium transition ${
                showOrg
                  ? 'border-[#f1cb94]/60 bg-[#f1cb94]/15 text-[#ffe3ad]'
                  : 'border-[#33465f] bg-[#0a182a] text-[#8ea3bc] hover:text-white'
              }`}
            >
              <span
                className={`h-2 w-2 rounded-full transition ${
                  showOrg ? 'bg-[#f1cb94]' : 'bg-[#566b85]'
                }`}
              />
              {showOrg
                ? data.lang === 'en'
                  ? 'Shown'
                  : 'แสดง'
                : data.lang === 'en'
                  ? 'Hidden'
                  : 'ซ่อนไว้'}
            </button>
          </div>
          {showOrg && (
            <input
              id="org"
              maxLength={FIELD_LIMITS.org}
              value={data.org}
              onChange={(e) => {
                lastOrgRef.current = e.target.value;
                onChange({ org: e.target.value });
              }}
              placeholder={copy.orgPlaceholder}
              className="w-full rounded-[11px] border border-[#3a4d66] bg-[#0a182a] px-4 py-2.5 text-white placeholder-[#677d99] transition focus:border-[#ebc081] focus:outline-none focus:ring-2 focus:ring-[#ebc081]/35"
            />
          )}
        </div>

        <div>
          <label htmlFor="rep" className="mb-1.5 block text-sm text-[#dce6f5]">
            {copy.repLabel}
          </label>
          <input
            id="rep"
            required
            maxLength={FIELD_LIMITS.rep}
            value={data.rep}
            onChange={(e) => onChange({ rep: e.target.value })}
            placeholder={copy.repPlaceholder}
            className="w-full rounded-[11px] border border-[#3a4d66] bg-[#0a182a] px-4 py-2.5 text-white placeholder-[#677d99] transition focus:border-[#ebc081] focus:outline-none focus:ring-2 focus:ring-[#ebc081]/35"
          />
        </div>
      </div>

      {/* Collapsible Card Customization Panel */}
      <div className="mt-4 rounded-2xl border border-[#977b50]/40 bg-[#0a1729] px-4 py-3.5">
        <button
          type="button"
          onClick={() => setCustomizeOpen((v) => !v)}
          aria-expanded={customizeOpen}
          className="flex w-full cursor-pointer items-center justify-between gap-2 text-left text-sm font-medium text-[#ffda9d]"
        >
          <span className="inline-flex items-center gap-2">
            <SlidersHorizontal className="h-4 w-4 shrink-0" />
            {copy.customizeTitle}
          </span>
          <ChevronDown
            className={`h-4 w-4 shrink-0 transition-transform duration-200 ${
              customizeOpen ? 'rotate-180' : ''
            }`}
          />
        </button>

        <AnimatePresence initial={false}>
          {customizeOpen && (
            <motion.div
              key="customize-panel"
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.25 }}
              className="overflow-hidden"
            >
              <div className="mt-3.5 space-y-3.5 border-t border-[#22354f] pt-3.5">
                {/* Hands holding gift & Gift box style (only for gloved-box themes) */}
                {!OCCASION_THEMES[data.occasion]?.artworkUrl && (
                  <>
                    <div>
                      <label htmlFor="hand" className="mb-1.5 block text-sm text-[#dce6f5]">
                        {copy.handLabel}
                      </label>
                      <select
                        id="hand"
                        value={data.design.hand}
                        onChange={(e) => onDesignChange({ hand: Number(e.target.value) })}
                        className="w-full cursor-pointer rounded-[10px] border border-[#425969] bg-[#15283d] px-3 py-2 text-sm text-[#f9efdb] focus:border-[#ebc081] focus:outline-none"
                      >
                        {HAND_OPTIONS[data.lang].map((label, idx) => (
                          <option key={idx} value={idx}>
                            {label}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label htmlFor="box" className="mb-1.5 block text-sm text-[#dce6f5]">
                        {copy.boxLabel}
                      </label>
                      <select
                        id="box"
                        value={data.design.box}
                        onChange={(e) => onDesignChange({ box: Number(e.target.value) })}
                        className="w-full cursor-pointer rounded-[10px] border border-[#425969] bg-[#15283d] px-3 py-2 text-sm text-[#f9efdb] focus:border-[#ebc081] focus:outline-none"
                      >
                        {BOX_OPTIONS[data.lang].map((label, idx) => (
                          <option key={idx} value={idx}>
                            {label}
                          </option>
                        ))}
                      </select>
                    </div>
                  </>
                )}

                {/* Closing emoji picker */}
                <div>
                  <div className="mb-1.5 text-sm text-[#dce6f5]">{copy.emojiLabel}</div>
                  <div role="group" aria-label={copy.emojiLabel} className="flex flex-wrap gap-1.5">
                    {MASCOT_ICONS.map((emoji, idx) => {
                      const active = data.design.icon === idx;
                      return (
                        <button
                          key={idx}
                          type="button"
                          aria-pressed={active}
                          onClick={() => onDesignChange({ icon: idx })}
                          className={`cursor-pointer rounded-full border px-2.5 py-1.5 text-[15px] leading-none transition ${
                            active
                              ? 'border-[#ffdc91] bg-[#31445a] text-[#fff5df]'
                              : 'border-transparent bg-[#14283e] text-[#ffe2b2] hover:border-[#6a7f9a]'
                          }`}
                        >
                          {idx === 0 ? (
                            <span className="px-1 text-xs font-medium">{copy.emojiOff}</span>
                          ) : (
                            emoji
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Sender logo upload */}
                <div>
                  <label htmlFor="logoFile" className="mb-1.5 block text-sm text-[#dce6f5]">
                    {copy.logoLabel}
                  </label>
                  <input
                    ref={fileInputRef}
                    id="logoFile"
                    type="file"
                    disabled={isProcessingLogo}
                    accept="image/png,image/jpeg,image/webp"
                    onChange={handleLogoUpload}
                    className="w-full cursor-pointer rounded-[10px] border border-[#3a4d66] bg-[#0d1c30] px-3 py-2 text-xs text-[#dce6f5] file:mr-3 file:cursor-pointer file:rounded-md file:border-0 file:bg-[#f1cb94] file:px-3 file:py-1 file:text-xs file:font-semibold file:text-[#0c1a2e] hover:file:brightness-105"
                  />

                  {data.design.logo && (
                    <button
                      type="button"
                      onClick={handleRemoveLogo}
                      className="mt-2 inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-[#182e47] px-3 py-1 text-xs font-medium text-[#ffe2b2] transition hover:bg-[#233f5e]"
                    >
                      <RotateCcw className="h-3 w-3" />
                      {copy.restoreLogoBtn}
                    </button>
                  )}
                </div>

                {/* Logo size slider */}
                <div>
                  <div className="flex items-center gap-3">
                    <label htmlFor="logoSize" className="text-sm text-[#dce6f5]">
                      {copy.logoSizeLabel}
                    </label>
                    <output
                      htmlFor="logoSize"
                      className="ml-auto text-sm font-medium text-[#ffd89b] tabular-nums"
                    >
                      {data.design.logoSize}%
                    </output>
                    <button
                      type="button"
                      onClick={() => onDesignChange({ logoSize: 100 })}
                      className="cursor-pointer rounded-full bg-[#233853] px-2.5 py-1 text-xs font-medium text-[#ffe4b4] transition hover:bg-[#2d486a]"
                    >
                      {copy.resetSizeBtn}
                    </button>
                  </div>

                  <input
                    id="logoSize"
                    type="range"
                    min={50}
                    max={200}
                    step={5}
                    value={data.design.logoSize}
                    onChange={(e) => onDesignChange({ logoSize: Number(e.target.value) })}
                    className="mt-1.5 h-7 w-full cursor-pointer accent-[#efc47f]"
                  />

                  <small className="block text-[12px] leading-relaxed text-[#94a7be]">
                    {copy.logoHint}
                  </small>
                </div>

                {/* Brand Kit Preset Actions (Team only) */}
                {mode === 'team' && (
                  <div className="flex flex-wrap items-center gap-2 border-t border-[#22354f] pt-3">
                    <button
                      type="button"
                      onClick={onSaveBrandKit}
                      className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-[#d3ac6c]/50 bg-[#14273e] px-3 py-1.5 text-xs font-medium text-[#ffe1ac] transition hover:border-[#f1cb94] hover:bg-[#1c3452]"
                    >
                      <BookmarkCheck className="h-3.5 w-3.5" />
                      {copy.savePresetBtn}
                    </button>

                    {hasBrandKit && (
                      <button
                        type="button"
                        onClick={onClearBrandKit}
                        className="inline-flex cursor-pointer items-center gap-1 rounded-full px-2.5 py-1.5 text-xs text-[#94a7be] transition hover:text-[#ffb4b4]"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        {copy.clearPresetBtn}
                      </button>
                    )}
                  </div>
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Greeting Mode Fieldset */}
      <fieldset className="mt-4 border-0 p-0">
        <legend className="mb-1.5 text-sm font-medium text-[#dce6f5]">
          {copy.greetingLegend}
        </legend>

        <div className="flex flex-wrap items-center gap-5">
          <label className="inline-flex cursor-pointer items-center gap-2 text-sm text-[#e8eef7]">
            <input
              type="radio"
              name="greetingMode"
              checked={data.greetingMode === 'standard'}
              onChange={() => onChange({ greetingMode: 'standard' })}
              className="h-4 w-4 accent-[#efbf76]"
            />
            <span>{copy.greetingStandard}</span>
          </label>

          <label className="inline-flex cursor-pointer items-center gap-2 text-sm text-[#e8eef7]">
            <input
              type="radio"
              name="greetingMode"
              checked={data.greetingMode === 'custom'}
              onChange={() => onChange({ greetingMode: 'custom' })}
              className="h-4 w-4 accent-[#efbf76]"
            />
            <span>{copy.greetingCustom}</span>
          </label>
        </div>

        {data.greetingMode === 'custom' && (
          <div className="mt-2.5">
            <textarea
              id="customMessage"
              rows={4}
              required
              maxLength={FIELD_LIMITS.customMessage}
              value={data.customMessage}
              onChange={(e) => onChange({ customMessage: e.target.value })}
              placeholder={copy.customMsgPlaceholder}
              className="w-full resize-y rounded-[12px] border border-[#ad9263] bg-[#0a182a] px-3.5 py-2.5 text-sm text-white placeholder-[#677d99] focus:border-[#f1cb94] focus:outline-none focus:ring-2 focus:ring-[#ebc081]/35"
            />
            <div className="mt-1 flex items-center justify-between text-xs text-[#94a7be]">
              <span>{copy.customMsgNote}</span>
              <output className="font-medium text-[#ffd798] tabular-nums">
                {data.customMessage.length} / {FIELD_LIMITS.customMessage}
              </output>
            </div>
          </div>
        )}
      </fieldset>

      {/* Optional Sender Voice Greeting Recorder */}
      <VoiceRecorder
        lang={data.lang}
        voiceAudio={data.voiceAudio}
        voiceDuration={data.voiceDuration}
        onChange={(voiceAudio, voiceDuration) => onChange({ voiceAudio, voiceDuration })}
      />

      {/* Action Buttons */}
      <div className="mt-6 mb-3.5 grid grid-cols-2 gap-2.5">
        <button
          type="submit"
          className="btn-gold col-span-2 inline-flex cursor-pointer items-center justify-center gap-2 rounded-full px-5 py-3 text-[15px] font-bold transition active:scale-[0.98]"
        >
          <Eye className="h-4 w-4" />
          {copy.previewBtn}
        </button>

        <button
          type="button"
          disabled={isCreatingLink}
          onClick={handleCopyClick}
          className="inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-full border border-[#6a7f9a] bg-transparent px-4 py-3 text-sm font-semibold text-[#e0ecff] transition hover:border-[#f1cb94] hover:text-[#fff5df] active:scale-[0.98] disabled:opacity-60"
        >
          {justCopied ? <Check className="h-4 w-4 text-[#f1cb94]" /> : <Copy className="h-4 w-4" />}
          {copy.copyBtn}
        </button>

        <button
          type="button"
          disabled={isCreatingLink}
          onClick={onShareLine}
          className="inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-full bg-[#07b95a] px-4 py-3 text-sm font-semibold text-white transition hover:brightness-105 active:scale-[0.98] disabled:opacity-60"
        >
          <MessageCircle className="h-4 w-4" />
          {copy.lineBtn}
        </button>

        <button
          type="button"
          disabled={isSavingPng}
          onClick={onSavePng}
          className="col-span-2 inline-flex cursor-pointer items-center justify-center gap-2 rounded-full border border-[#6a7f9a] bg-transparent px-4 py-3 text-sm font-semibold text-[#e0ecff] transition hover:border-[#f1cb94] hover:text-[#fff5df] active:scale-[0.98] disabled:cursor-wait disabled:opacity-60"
        >
          <Download className="h-4 w-4" />
          {isSavingPng ? copy.savingPngBtn : copy.savePngBtn}
        </button>
      </div>

      <small className="block text-[13px] leading-relaxed text-[#94a7be]">
        {copy.privacyNote}
      </small>

      {statusMsg && (
        <div role="status" className="mt-2.5 text-sm font-medium text-[#ffe1a4]">
          {statusMsg}
        </div>
      )}

      {manualUrl && (
        <input
          readOnly
          value={manualUrl}
          onFocus={(e) => e.currentTarget.select()}
          aria-label="Shareable card URL"
          className="mt-2 w-full rounded-lg border border-[#415369] bg-[#081424] px-3 py-2 text-xs text-[#dce6f5]"
        />
      )}

      {/* Recently Created Links History (Team only) */}
      {mode === 'team' && recentCards.length > 0 && (
        <div className="mt-5 rounded-2xl border border-[#2c4059] bg-[#081424]/80 px-4 py-3">
          <button
            type="button"
            onClick={() => setRecentOpen((v) => !v)}
            aria-expanded={recentOpen}
            className="flex w-full cursor-pointer items-center justify-between text-xs font-medium text-[#c4d2e4]"
          >
            <span className="inline-flex items-center gap-1.5">
              <Clock className="h-3.5 w-3.5 text-[#f1cb94]" />
              {copy.recentTitle} ({recentCards.length})
            </span>
            <ChevronDown
              className={`h-3.5 w-3.5 transition-transform ${recentOpen ? 'rotate-180' : ''}`}
            />
          </button>

          {recentOpen && (
            <div className="mt-3 space-y-2 border-t border-[#1e3148] pt-3">
              {recentCards.map((item) => {
                const occTheme = OCCASION_THEMES[item.occasion] ?? OCCASION_THEMES.newyear2027;
                return (
                  <div
                    key={item.id}
                    className="flex items-center justify-between gap-2 rounded-xl bg-[#0d1c30] px-3 py-2 text-xs"
                  >
                    <div className="min-w-0">
                      <div className="truncate font-medium text-[#fff5df]">{item.person}</div>
                      <div className="truncate text-[11px] text-[#8fa4bd]">
                        {item.org ? `${item.org} · ` : ''}
                        {data.lang === 'en' ? occTheme.labelEn : occTheme.labelTh}
                      </div>
                    </div>
                    <div className="flex shrink-0 items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => onCopyRecentUrl(item.url)}
                        className="cursor-pointer rounded-lg border border-[#425973] px-2 py-1 text-[11px] text-[#dce6f5] hover:border-[#f1cb94]"
                      >
                        {copy.recentCopy}
                      </button>
                      <a
                        href={item.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label={copy.recentOpen}
                        className="inline-flex items-center rounded-lg border border-[#425973] p-1 text-[#dce6f5] hover:border-[#f1cb94]"
                      >
                        <ExternalLink className="h-3 w-3" />
                      </a>
                    </div>
                  </div>
                );
              })}

              <button
                type="button"
                onClick={onClearRecentCards}
                className="mt-1 inline-flex cursor-pointer items-center gap-1 text-[11px] text-[#8fa4bd] hover:text-[#ffb4b4]"
              >
                <Trash2 className="h-3 w-3" />
                {copy.recentClear}
              </button>
            </div>
          )}
        </div>
      )}
    </form>
  );
}
