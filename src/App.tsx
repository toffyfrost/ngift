import { useCallback, useEffect, useState } from 'react';
import { CardEditor } from './components/CardEditor';
import { GiftCard } from './components/GiftCard';
import { COPY, type CardData, type CardStage } from './types/card';
import { decodeGiftHash, encodeGiftLink, shareViaLine } from './utils/codec';
import { exportCardPng } from './utils/exportPng';

const INITIAL_DATA: CardData = {
  person: '',
  org: '',
  rep: '',
  lang: 'th',
  customMessage: '',
};

export function App() {
  const [data, setData] = useState<CardData>(INITIAL_DATA);
  const [isViewer, setIsViewer] = useState(false);
  const [canReturnToEditor, setCanReturnToEditor] = useState(false);
  const [stage, setStage] = useState<CardStage>('front');
  const [burstKey, setBurstKey] = useState(0);
  const [statusMsg, setStatusMsg] = useState('');
  const [manualUrl, setManualUrl] = useState('');
  const [isSavingPng, setIsSavingPng] = useState(false);

  const syncFromHash = useCallback(() => {
    const hash = window.location.hash;
    setStage('front');
    setManualUrl('');

    if (hash.startsWith('#gift=')) {
      const decoded = decodeGiftHash(hash);
      if (decoded) {
        setData(decoded);
        setIsViewer(true);
        setCanReturnToEditor(false);
        setStatusMsg('');
        return;
      }
      setIsViewer(false);
      setCanReturnToEditor(false);
      setStatusMsg(COPY.th.invalidLinkMsg);
      return;
    }

    setIsViewer(false);
    setCanReturnToEditor(false);
  }, []);

  useEffect(() => {
    syncFromHash();
    window.addEventListener('hashchange', syncFromHash);
    return () => window.removeEventListener('hashchange', syncFromHash);
  }, [syncFromHash]);

  const handleChange = (patch: Partial<CardData>) => {
    setData((prev) => ({ ...prev, ...patch }));
    setStatusMsg('');
    setManualUrl('');
  };

  const validateForm = (): boolean => {
    const form = document.getElementById('card-editor-form') as HTMLFormElement | null;
    if (!form) return true;
    return form.reportValidity();
  };

  const handlePreview = () => {
    if (!validateForm()) return;
    setIsViewer(true);
    setCanReturnToEditor(true);
    setStage('front');
    window.scrollTo({ top: 0, behavior: 'instant' });
  };

  const handleBackToEditor = () => {
    setStage('front');
    setIsViewer(false);
    setCanReturnToEditor(false);
  };

  const handleOpenGift = () => {
    if (!isViewer) {
      if (!validateForm()) return;
      setIsViewer(true);
      setCanReturnToEditor(true);
    }
    setBurstKey((k) => k + 1);
    setStage('story');
  };

  const handleFinishStory = useCallback(() => {
    setBurstKey((k) => k + 1);
    setStage('reveal');
  }, []);

  const handleReplay = () => {
    setStage('front');
  };

  const handleCopyLink = async () => {
    if (!validateForm()) return;
    const url = encodeGiftLink(data);
    try {
      await navigator.clipboard.writeText(url);
      setStatusMsg(COPY[data.lang].copiedMsg);
      setManualUrl('');
    } catch {
      setManualUrl(url);
      setStatusMsg(COPY[data.lang].copiedMsg);
    }
  };

  const handleShareLine = () => {
    if (!validateForm()) return;
    const url = encodeGiftLink(data);
    const mode = shareViaLine(url, data.lang);
    if (mode === 'desktop') {
      setStatusMsg(COPY[data.lang].lineDesktopMsg);
    }
  };

  const handleSavePng = async () => {
    if (!data.person.trim() || !data.org.trim()) {
      validateForm();
      return;
    }
    setIsSavingPng(true);
    setStatusMsg('');
    try {
      await exportCardPng(data.person.trim(), data.org.trim());
      setStatusMsg(COPY[data.lang].pngSavedMsg);
    } catch {
      setStatusMsg(COPY[data.lang].pngErrorMsg);
    } finally {
      setIsSavingPng(false);
    }
  };

  return (
    <main
      className={
        isViewer
          ? 'flex min-h-dvh items-center justify-center bg-[#020710] p-0'
          : 'bg-midnight-studio flex min-h-svh flex-col items-center justify-center gap-10 px-[6%] py-8 md:flex-row md:gap-[clamp(28px,6vw,96px)] md:px-[5%] md:py-9'
      }
    >
      {!isViewer && (
        <CardEditor
          data={data}
          statusMsg={statusMsg}
          manualUrl={manualUrl}
          isSavingPng={isSavingPng}
          onChange={handleChange}
          onPreview={handlePreview}
          onCopyLink={handleCopyLink}
          onShareLine={handleShareLine}
          onSavePng={handleSavePng}
        />
      )}

      <div className={isViewer ? 'flex w-full justify-center' : 'hidden md:block'}>
        <GiftCard
          data={data}
          isViewer={isViewer}
          stage={stage}
          burstKey={burstKey}
          onOpenGift={handleOpenGift}
          onFinishStory={handleFinishStory}
          onReplay={handleReplay}
        />
      </div>

      {isViewer && canReturnToEditor && (
        <button
          type="button"
          onClick={handleBackToEditor}
          className="fixed top-3 left-3 z-30 cursor-pointer rounded-full border border-[#b7a37e]/50 bg-[#081525]/95 px-3.5 py-1.5 text-xs font-medium text-[#efd5ac] backdrop-blur transition hover:border-[#f1cb94] hover:text-white"
        >
          {COPY[data.lang].editBackBtn}
        </button>
      )}
    </main>
  );
}

export default App;
