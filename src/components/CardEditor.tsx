import { useState, type FormEvent } from 'react';
import { Check, Copy, Download, Eye, MessageCircle, Sparkles } from 'lucide-react';
import { COPY, FIELD_LIMITS, type CardData, type CardLanguage } from '../types/card';
import { NgiftLogo } from './NgiftLogo';

interface CardEditorProps {
  data: CardData;
  statusMsg: string;
  manualUrl: string;
  isSavingPng: boolean;
  onChange: (patch: Partial<CardData>) => void;
  onPreview: () => void;
  onCopyLink: () => void;
  onShareLine: () => void;
  onSavePng: () => void;
}

export function CardEditor({
  data,
  statusMsg,
  manualUrl,
  isSavingPng,
  onChange,
  onPreview,
  onCopyLink,
  onShareLine,
  onSavePng,
}: CardEditorProps) {
  const copy = COPY[data.lang];
  const [showCustomMessage, setShowCustomMessage] = useState(Boolean(data.customMessage));
  const [justCopied, setJustCopied] = useState(false);

  const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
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

  return (
    <form
      id="card-editor-form"
      onSubmit={handleSubmit}
      className="w-full max-w-[430px] text-left"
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
                  active
                    ? 'bg-[#f1cb94] text-[#0c1a2e]'
                    : 'text-[#aabbcf] hover:text-white'
                }`}
              >
                {lang.toUpperCase()}
              </button>
            );
          })}
        </div>
      </div>

      <h1 className="mt-6 mb-2 text-[clamp(27px,3vw,36px)] leading-tight font-semibold tracking-tight text-[#fff5df]">
        {copy.editorHeading}
      </h1>
      <p className="mb-5 text-[15px] leading-relaxed text-[#aabbcf]">{copy.editorSubheading}</p>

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
          <label htmlFor="org" className="mb-1.5 block text-sm text-[#dce6f5]">
            {copy.orgLabel}
          </label>
          <input
            id="org"
            required
            maxLength={FIELD_LIMITS.org}
            value={data.org}
            onChange={(e) => onChange({ org: e.target.value })}
            placeholder={copy.orgPlaceholder}
            className="w-full rounded-[11px] border border-[#3a4d66] bg-[#0a182a] px-4 py-2.5 text-white placeholder-[#677d99] transition focus:border-[#ebc081] focus:outline-none focus:ring-2 focus:ring-[#ebc081]/35"
          />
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

        <div>
          <button
            type="button"
            onClick={() => setShowCustomMessage((v) => !v)}
            className="inline-flex cursor-pointer items-center gap-1.5 text-xs font-medium text-[#f1cb94] transition hover:text-[#fff0c8]"
          >
            <Sparkles className="h-3.5 w-3.5" />
            {copy.customMsgToggle}
          </button>

          {showCustomMessage && (
            <textarea
              id="customMessage"
              rows={3}
              maxLength={FIELD_LIMITS.customMessage}
              value={data.customMessage}
              onChange={(e) => onChange({ customMessage: e.target.value })}
              placeholder={copy.customMsgPlaceholder}
              className="mt-2 w-full resize-none rounded-[11px] border border-[#3a4d66] bg-[#0a182a] px-4 py-2.5 text-sm text-white placeholder-[#677d99] transition focus:border-[#ebc081] focus:outline-none focus:ring-2 focus:ring-[#ebc081]/35"
            />
          )}
        </div>
      </div>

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
          onClick={handleCopyClick}
          className="inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-full border border-[#6a7f9a] bg-transparent px-4 py-3 text-sm font-semibold text-[#e0ecff] transition hover:border-[#f1cb94] hover:text-[#fff5df] active:scale-[0.98]"
        >
          {justCopied ? <Check className="h-4 w-4 text-[#f1cb94]" /> : <Copy className="h-4 w-4" />}
          {copy.copyBtn}
        </button>

        <button
          type="button"
          onClick={onShareLine}
          className="inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-full bg-[#07b95a] px-4 py-3 text-sm font-semibold text-white transition hover:brightness-105 active:scale-[0.98]"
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
    </form>
  );
}
