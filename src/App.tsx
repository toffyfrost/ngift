import { useCallback, useEffect, useState } from 'react';
import { CardEditor } from './components/CardEditor';
import { GiftCard } from './components/GiftCard';
import { COPY, DEFAULT_DESIGN, type CardData, type CardDesign, type CardStage } from './types/card';
import { createShareLink, decodeGiftHash, fetchShortCard, shareViaLine } from './utils/codec';
import { renderDesignArt } from './utils/designArt';
import { exportCardCoverPng, exportGreetingWishPng } from './utils/exportPng';

const INITIAL_DATA: CardData = {
  person: '',
  org: '',
  rep: '',
  lang: 'th',
  greetingMode: 'standard',
  customMessage: '',
  design: { ...DEFAULT_DESIGN },
};

export function App() {
  const [data, setData] = useState<CardData>(INITIAL_DATA);
  const [artUrl, setArtUrl] = useState<string>('/gift.webp');
  const [isViewer, setIsViewer] = useState(false);
  const [isLoadingCard, setIsLoadingCard] = useState(false);
  const [canReturnToEditor, setCanReturnToEditor] = useState(false);
  const [stage, setStage] = useState<CardStage>('front');
  const [burstKey, setBurstKey] = useState(0);
  const [statusMsg, setStatusMsg] = useState('');
  const [manualUrl, setManualUrl] = useState('');
  const [isCreatingLink, setIsCreatingLink] = useState(false);
  const [isSavingPng, setIsSavingPng] = useState(false);
  const [isSavingWish, setIsSavingWish] = useState(false);
  const [wishStatus, setWishStatus] = useState('');

  // Re-render custom hand/glove & gift box artwork whenever design changes
  useEffect(() => {
    let active = true;
    renderDesignArt(data.design.hand, data.design.box)
      .then((url) => {
        if (active) setArtUrl(url);
      })
      .catch(() => {
        if (active) setArtUrl('/gift.webp');
      });
    return () => {
      active = false;
    };
  }, [data.design.hand, data.design.box]);

  // Sync route from ?g=<shortId> or #gift=<hash>
  const syncFromUrl = useCallback(async () => {
    setStage('front');
    setManualUrl('');
    setWishStatus('');

    const params = new URLSearchParams(window.location.search);
    const shortId = params.get('g');
    if (shortId) {
      setIsLoadingCard(true);
      const loaded = await fetchShortCard(shortId);
      setIsLoadingCard(false);
      if (loaded) {
        setData(loaded);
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

    const hash = window.location.hash;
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
    void syncFromUrl();
    const onHashChange = () => {
      void syncFromUrl();
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, [syncFromUrl]);

  const handleChange = (patch: Partial<CardData>) => {
    setData((prev) => ({ ...prev, ...patch }));
    setStatusMsg('');
    setManualUrl('');
  };

  const handleDesignChange = (patch: Partial<CardDesign>) => {
    setData((prev) => ({ ...prev, design: { ...prev.design, ...patch } }));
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
    setWishStatus('');
    window.scrollTo({ top: 0, behavior: 'instant' });
  };

  const handleBackToEditor = () => {
    setStage('front');
    setWishStatus('');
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
    setWishStatus('');
    setStage('front');
  };

  const handleCopyLink = async () => {
    if (!validateForm()) return;
    setIsCreatingLink(true);
    setStatusMsg(COPY[data.lang].creatingLinkMsg);
    try {
      const { url, isShort } = await createShareLink(data);
      try {
        await navigator.clipboard.writeText(url);
        setStatusMsg(isShort ? COPY[data.lang].copiedShortMsg : COPY[data.lang].copiedHashMsg);
        setManualUrl(url);
      } catch {
        setManualUrl(url);
        setStatusMsg(isShort ? COPY[data.lang].copiedShortMsg : COPY[data.lang].copiedHashMsg);
      }
    } finally {
      setIsCreatingLink(false);
    }
  };

  const handleShareLine = async () => {
    if (!validateForm()) return;
    const isMobile =
      /Android|iPhone|iPad|iPod/i.test(navigator.userAgent) ||
      (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    const popup = !isMobile ? window.open('about:blank', '_blank') : null;
    if (popup) popup.opener = null;

    setIsCreatingLink(true);
    setStatusMsg(COPY[data.lang].creatingLinkMsg);
    try {
      const { url } = await createShareLink(data);
      setManualUrl(url);
      if (isMobile) {
        shareViaLine(url, data.lang);
      } else {
        setStatusMsg(COPY[data.lang].lineDesktopMsg);
        if (popup) {
          popup.location.replace(
            `https://social-plugins.line.me/lineit/share?url=${encodeURIComponent(url)}`,
          );
        } else {
          shareViaLine(url, data.lang);
        }
      }
    } catch {
      popup?.close();
    } finally {
      setIsCreatingLink(false);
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
      await exportCardCoverPng(data, artUrl);
      setStatusMsg(COPY[data.lang].pngSavedMsg);
    } catch {
      setStatusMsg(COPY[data.lang].pngErrorMsg);
    } finally {
      setIsSavingPng(false);
    }
  };

  const handleSaveWish = async () => {
    setIsSavingWish(true);
    setWishStatus(COPY[data.lang].savingPngBtn);
    try {
      await exportGreetingWishPng(data, artUrl);
      setWishStatus(COPY[data.lang].pngSavedMsg);
    } catch {
      setWishStatus(COPY[data.lang].pngErrorMsg);
    } finally {
      setIsSavingWish(false);
    }
  };

  if (isLoadingCard) {
    return (
      <main className="flex min-h-dvh items-center justify-center bg-[#020710] text-sm text-[#ffe1a4]">
        {COPY[data.lang].loadingCardMsg}
      </main>
    );
  }

  return (
    <main
      className={
        isViewer
          ? 'flex min-h-dvh items-center justify-center bg-[#020710] p-0'
          : 'bg-midnight-studio flex min-h-svh flex-col items-center justify-center gap-10 px-[6%] py-8 md:flex-row md:items-start md:gap-[clamp(28px,6vw,96px)] md:px-[5%] md:py-10'
      }
    >
      {!isViewer && (
        <CardEditor
          data={data}
          statusMsg={statusMsg}
          manualUrl={manualUrl}
          isCreatingLink={isCreatingLink}
          isSavingPng={isSavingPng}
          onChange={handleChange}
          onDesignChange={handleDesignChange}
          onStatusMsg={setStatusMsg}
          onPreview={handlePreview}
          onCopyLink={() => {
            void handleCopyLink();
          }}
          onShareLine={() => {
            void handleShareLine();
          }}
          onSavePng={() => {
            void handleSavePng();
          }}
        />
      )}

      <div
        className={
          isViewer ? 'flex w-full justify-center' : 'hidden md:sticky md:top-[5vh] md:block'
        }
      >
        <GiftCard
          data={data}
          artUrl={artUrl}
          isViewer={isViewer}
          stage={stage}
          burstKey={burstKey}
          isSavingWish={isSavingWish}
          wishStatus={wishStatus}
          onOpenGift={handleOpenGift}
          onFinishStory={handleFinishStory}
          onReplay={handleReplay}
          onSaveWish={() => {
            void handleSaveWish();
          }}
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
