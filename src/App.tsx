import { useCallback, useEffect, useState } from 'react';
import {
  BarChart3,
  Copy,
  ExternalLink,
  FileSpreadsheet,
  LifeBuoy,
  LogOut,
  Settings2,
  Shield,
  Sparkles,
  Users,
  X,
} from 'lucide-react';
import { AdminDashboard } from './components/AdminDashboard';
import { BulkCsvPanel } from './components/BulkCsvPanel';
import { CardEditor } from './components/CardEditor';
import { GiftCard } from './components/GiftCard';
import { NgiftLogo } from './components/NgiftLogo';
import { SupportBoardPanel } from './components/SupportBoardPanel';
import { TeamAuthGate } from './components/TeamAuthGate';
import { TeamSettingsPanel } from './components/TeamSettingsPanel';
import { TrackingDashboard } from './components/TrackingDashboard';
import {
  COPY,
  DEFAULT_DESIGN,
  OCCASION_THEMES,
  type CardData,
  type CardDesign,
  type CardStage,
  type SentCardRecord,
} from './types/card';
import {
  fetchCurrentUser,
  fetchMyTeamWorkspace,
  logoutTeamUser,
  saveMyTeamWorkspace,
  type TeamUser,
} from './utils/auth';
import {
  createShareLink,
  decodeGiftHash,
  encodeGiftHashLink,
  fetchCardStats,
  fetchShortCard,
  shareViaLine,
} from './utils/codec';
import { renderDesignArt } from './utils/designArt';
import { exportCardCoverPng, exportGreetingWishPng } from './utils/exportPng';
import {
  buildExternalBrowserUrl,
  getExternalBrowserHref,
  isAndroid,
  isInAppBrowser,
  openInDefaultBrowser,
} from './utils/externalBrowser';
import {
  playOpenChime,
  playRevealChord,
  startAmbientMusic,
  stopAmbientMusic,
} from './utils/sound';
import type { BrandKitPreset, TeamWorkspaceConfig } from './utils/storage';

type TeamTab = 'studio' | 'bulk' | 'tracking' | 'support' | 'settings';
type AppRouteMode = 'public' | 'team' | 'admin';

function detectRouteMode(): AppRouteMode {
  if (typeof window === 'undefined') return 'public';
  const path = window.location.pathname.toLowerCase();
  if (path.startsWith('/admin')) return 'admin';
  if (path.startsWith('/team')) return 'team';
  return 'public';
}

function buildEmptyData(): CardData {
  return {
    person: '',
    org: '',
    rep: '',
    lang: 'th',
    occasion: 'newyear2027',
    greetingMode: 'standard',
    customMessage: '',
    design: { ...DEFAULT_DESIGN },
  };
}

const DEFAULT_TEAM_CONFIG: TeamWorkspaceConfig = {
  teamCode: '',
  customDomain: '',
  enable3dTilt: true,
};

export function App() {
  const [appMode] = useState<AppRouteMode>(() => detectRouteMode());
  const [teamUser, setTeamUser] = useState<TeamUser | null>(null);
  const [isCheckingAuth, setIsCheckingAuth] = useState(() => detectRouteMode() !== 'public');
  const [teamTab, setTeamTab] = useState<TeamTab>('studio');
  const [teamConfig, setTeamConfig] = useState<TeamWorkspaceConfig>(DEFAULT_TEAM_CONFIG);

  const [data, setData] = useState<CardData>(() => buildEmptyData());
  const [artUrl, setArtUrl] = useState<string>('/gift.webp');
  const [isViewer, setIsViewer] = useState(false);
  const [isLoadingCard, setIsLoadingCard] = useState(false);
  const [canReturnToEditor, setCanReturnToEditor] = useState(false);
  const [stage, setStage] = useState<CardStage>('front');
  const [burstKey, setBurstKey] = useState(0);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [bgmPlaying, setBgmPlaying] = useState(false);
  const [statusMsg, setStatusMsg] = useState('');
  const [manualUrl, setManualUrl] = useState('');
  const [isCreatingLink, setIsCreatingLink] = useState(false);
  const [isSavingPng, setIsSavingPng] = useState(false);
  const [isSavingWish, setIsSavingWish] = useState(false);
  const [wishStatus, setWishStatus] = useState('');
  const [hasBrandKit, setHasBrandKit] = useState(false);
  const [recentCards, setRecentCards] = useState<SentCardRecord[]>([]);
  const [isRefreshingStats, setIsRefreshingStats] = useState(false);
  const [inAppBrowser] = useState(() => isInAppBrowser());
  const [pendingAutoAction, setPendingAutoAction] = useState<
    'open' | 'save-wish' | 'save-cover' | null
  >(null);
  const [fallbackPngModal, setFallbackPngModal] = useState<{
    dataUrl: string;
    targetUrl: string;
  } | null>(null);
  const [copiedFallbackLink, setCopiedFallbackLink] = useState(false);

  const theme = OCCASION_THEMES[data.occasion];
  const isEn = data.lang === 'en';
  const effectiveCustomDomain = appMode === 'team' ? teamConfig.customDomain : '';

  // Re-render custom hand/glove & gift box artwork whenever design changes,
  // or use the occasion's dedicated artwork (e.g. Merry Christmas Santa/Reindeer/Tree)
  useEffect(() => {
    const fixedArtwork = OCCASION_THEMES[data.occasion]?.artworkUrl;
    if (fixedArtwork) {
      setArtUrl(fixedArtwork);
      return;
    }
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
  }, [data.occasion, data.design.hand, data.design.box]);

  // Sync route from ?g=<shortId> or #gift=<hash>
  const syncFromUrl = useCallback(async () => {
    setStage('front');
    setManualUrl('');
    setWishStatus('');

    const params = new URLSearchParams(window.location.search);
    const shortId = params.get('g');
    const openParam = params.get('open');
    const saveParam = params.get('save');

    const scheduleAutoActionIfExternal = () => {
      if (isInAppBrowser()) return;
      if (saveParam === 'wish') {
        setPendingAutoAction('save-wish');
      } else if (saveParam === 'cover') {
        setPendingAutoAction('save-cover');
      } else if (openParam === '1') {
        setPendingAutoAction('open');
      }
      if (openParam || saveParam) {
        try {
          const cleanUrl = new URL(window.location.href);
          cleanUrl.searchParams.delete('open');
          cleanUrl.searchParams.delete('save');
          window.history.replaceState({}, '', cleanUrl.toString());
        } catch {
          // Non-critical history cleanup
        }
      }
    };

    if (shortId) {
      setIsLoadingCard(true);
      const loaded = await fetchShortCard(shortId);
      setIsLoadingCard(false);
      if (loaded) {
        setData(loaded);
        setIsViewer(true);
        setCanReturnToEditor(false);
        setStatusMsg('');
        scheduleAutoActionIfExternal();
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
        scheduleAutoActionIfExternal();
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

  // Execute auto-open or auto-save once handed off to the default external browser
  useEffect(() => {
    if (!pendingAutoAction || !isViewer || isLoadingCard) return;
    const action = pendingAutoAction;
    setPendingAutoAction(null);

    if (action === 'open') {
      setBurstKey((k) => k + 1);
      setStage('story');
      return;
    }

    if (action === 'save-wish') {
      setStage('reveal');
      setIsSavingWish(true);
      setWishStatus(COPY[data.lang].savingPngBtn);
      void exportGreetingWishPng(data, artUrl)
        .then(() => setWishStatus(COPY[data.lang].pngSavedMsg))
        .catch(() => setWishStatus(COPY[data.lang].pngErrorMsg))
        .finally(() => setIsSavingWish(false));
      return;
    }

    if (action === 'save-cover') {
      setIsSavingPng(true);
      void exportCardCoverPng(data, artUrl)
        .then(() => setStatusMsg(COPY[data.lang].pngSavedMsg))
        .catch(() => setStatusMsg(COPY[data.lang].pngErrorMsg))
        .finally(() => setIsSavingPng(false));
    }
  }, [pendingAutoAction, isViewer, isLoadingCard, data, artUrl]);

  // Attempt immediate external-browser breakout on Android in-app browsers (e.g. Messenger/FB)
  // once per session when a recipient lands on a shared gift link.
  useEffect(() => {
    if (!isViewer || canReturnToEditor || isLoadingCard || !inAppBrowser || !isAndroid()) return;
    try {
      const key = 'ngift_auto_breakout_v1';
      if (sessionStorage.getItem(key) === window.location.href) return;
      sessionStorage.setItem(key, window.location.href);
    } catch {
      // Ignore storage errors in restricted WebViews
    }
    openInDefaultBrowser(buildExternalBrowserUrl(window.location.href));
  }, [isViewer, canReturnToEditor, isLoadingCard, inAppBrowser]);

  // Stop background music cleanly when leaving page or hiding tab
  useEffect(() => {
    const onVisibility = () => {
      if (document.hidden) {
        stopAmbientMusic();
        setBgmPlaying(false);
      }
    };
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      document.removeEventListener('visibilitychange', onVisibility);
      stopAmbientMusic();
    };
  }, []);

  // Load isolated workspace data for an authenticated team user
  const hydrateTeamWorkspace = useCallback(async (user: TeamUser) => {
    const ws = await fetchMyTeamWorkspace();
    if (!ws) {
      setData((prev) => ({ ...prev, rep: prev.rep || user.name }));
      setTeamConfig(DEFAULT_TEAM_CONFIG);
      setRecentCards([]);
      setHasBrandKit(false);
      return;
    }
    setTeamConfig({
      teamCode: '',
      customDomain: ws.customDomain || '',
      enable3dTilt: ws.enable3dTilt,
    });
    setRecentCards(ws.recentCards || []);
    if (ws.brandKit) {
      const kit = ws.brandKit;
      setData((prev) => ({
        ...prev,
        rep: kit.rep ?? user.name,
        occasion: kit.occasion ?? prev.occasion,
        greetingMode: kit.greetingMode ?? prev.greetingMode,
        customMessage: kit.customMessage ?? prev.customMessage,
        design: { ...DEFAULT_DESIGN, ...kit.design },
      }));
      setHasBrandKit(true);
    } else {
      setData((prev) => ({ ...prev, rep: prev.rep || user.name }));
      setHasBrandKit(false);
    }
  }, []);

  // Check existing session when opening /team or /admin
  useEffect(() => {
    if (appMode === 'public') return;
    let active = true;
    setIsCheckingAuth(true);
    fetchCurrentUser()
      .then(async (user) => {
        if (!active) return;
        setTeamUser(user);
        if (user && appMode === 'team') {
          await hydrateTeamWorkspace(user);
        }
      })
      .finally(() => {
        if (active) setIsCheckingAuth(false);
      });
    return () => {
      active = false;
    };
  }, [appMode, hydrateTeamWorkspace]);

  const handleAuthenticated = (user: TeamUser) => {
    setTeamUser(user);
    void hydrateTeamWorkspace(user);
  };

  const handleLogout = async () => {
    stopAmbientMusic();
    setBgmPlaying(false);
    await logoutTeamUser();
    setTeamUser(null);
    setTeamTab('studio');
    setTeamConfig(DEFAULT_TEAM_CONFIG);
    setData(buildEmptyData());
    setRecentCards([]);
    setHasBrandKit(false);
    setStatusMsg('');
    setManualUrl('');
  };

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

  const handleUpdateTeamConfig = (patch: Partial<TeamWorkspaceConfig>) => {
    setTeamConfig((prev) => {
      const next = { ...prev, ...patch };
      if (appMode === 'team' && teamUser) {
        void saveMyTeamWorkspace({
          customDomain: next.customDomain,
          enable3dTilt: next.enable3dTilt,
        });
      }
      return next;
    });
  };

  const handleApplyCloudBrandKit = (
    kit: BrandKitPreset,
    customDomain?: string,
    enable3dTilt?: boolean,
  ) => {
    setData((prev) => ({
      ...prev,
      rep: kit.rep ?? prev.rep,
      occasion: kit.occasion ?? prev.occasion,
      greetingMode: kit.greetingMode ?? prev.greetingMode,
      customMessage: kit.customMessage ?? prev.customMessage,
      design: { ...DEFAULT_DESIGN, ...kit.design },
    }));
    setHasBrandKit(true);
    setTeamConfig((prev) => ({
      ...prev,
      customDomain: typeof customDomain === 'string' ? customDomain : prev.customDomain,
      enable3dTilt: typeof enable3dTilt === 'boolean' ? enable3dTilt : prev.enable3dTilt,
    }));
  };

  const handleSaveBrandKit = () => {
    setHasBrandKit(true);
    setStatusMsg(COPY[data.lang].presetSavedMsg);
    if (appMode === 'team' && teamUser) {
      void saveMyTeamWorkspace({
        brandKit: {
          rep: data.rep,
          occasion: data.occasion,
          design: data.design,
          greetingMode: data.greetingMode,
          customMessage: data.customMessage,
        },
      });
    }
  };

  const handleClearBrandKit = () => {
    setHasBrandKit(false);
    setStatusMsg(COPY[data.lang].presetClearedMsg);
    if (appMode === 'team' && teamUser) {
      void saveMyTeamWorkspace({ brandKit: null });
    }
  };

  const validateForm = (): boolean => {
    const form = document.getElementById('card-editor-form') as HTMLFormElement | null;
    if (!form) return true;
    return form.reportValidity();
  };

  // Switch active BGM melody immediately if the user changes occasion while music is playing
  useEffect(() => {
    if (bgmPlaying && soundEnabled) {
      void startAmbientMusic(data.occasion);
    }
  }, [data.occasion, bgmPlaying, soundEnabled]);

  const handleEnableSound = () => {
    setSoundEnabled(true);
    void startAmbientMusic(data.occasion).then((started) => {
      setBgmPlaying(started);
    });
  };

  const handleToggleSound = () => {
    if (soundEnabled && bgmPlaying) {
      setSoundEnabled(false);
      stopAmbientMusic();
      setBgmPlaying(false);
      return;
    }
    setSoundEnabled(true);
    void startAmbientMusic(data.occasion).then((started) => {
      setBgmPlaying(started);
    });
  };

  const handlePreview = () => {
    if (!validateForm()) return;
    setIsViewer(true);
    setCanReturnToEditor(true);
    setStage('front');
    setWishStatus('');
    if (soundEnabled) {
      void startAmbientMusic(data.occasion).then((started) => setBgmPlaying(started));
    }
    window.scrollTo({ top: 0, behavior: 'instant' });
  };

  const handleBackToEditor = () => {
    stopAmbientMusic();
    setBgmPlaying(false);
    setStage('front');
    setWishStatus('');
    setIsViewer(false);
    setCanReturnToEditor(false);
  };

  const handleOpenGift = () => {
    const openLocally = () => {
      if (soundEnabled) {
        void startAmbientMusic(data.occasion).then((started) => setBgmPlaying(started));
        playOpenChime(data.occasion);
      }
      setBurstKey((k) => k + 1);
      setStage('story');
    };

    if (!isViewer) {
      if (!validateForm()) return;
      setIsViewer(true);
      setCanReturnToEditor(true);
      openLocally();
      return;
    }

    // Break out of any in-app chat/social browser into the system default browser
    if (!canReturnToEditor && inAppBrowser) {
      const target = buildExternalBrowserUrl(window.location.href, { open: '1' });
      openInDefaultBrowser(target);
      // Fallback if a strict WebView blocks breakout so the user is never stuck
      window.setTimeout(() => {
        if (!document.hidden) {
          openLocally();
        }
      }, 900);
      return;
    }

    openLocally();
  };

  const handleFinishStory = useCallback(() => {
    if (soundEnabled) playRevealChord();
    setBurstKey((k) => k + 1);
    setStage('reveal');
  }, [soundEnabled]);

  const handleReplay = () => {
    setWishStatus('');
    setStage('front');
  };

  const syncRecentCards = (nextList: SentCardRecord[]) => {
    const trimmed = nextList.slice(0, 100);
    setRecentCards(trimmed);
    if (appMode === 'team' && teamUser) {
      void saveMyTeamWorkspace({ recentCards: trimmed });
    }
  };

  const recordRecent = (url: string, shortId?: string) => {
    if (appMode !== 'team' || !teamUser) return;
    const entry: SentCardRecord = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      shortId,
      person: data.person.trim(),
      org: data.org.trim(),
      occasion: data.occasion,
      url,
      createdAt: new Date().toISOString(),
      views: 0,
      lastOpenedAt: null,
    };
    syncRecentCards([entry, ...recentCards.filter((item) => item.url !== url)]);
  };

  const handleBulkCardsCreated = (records: Omit<SentCardRecord, 'id' | 'createdAt'>[]) => {
    let list = [...recentCards];
    for (let i = records.length - 1; i >= 0; i--) {
      const rec = records[i];
      list = [
        {
          ...rec,
          id: `${Date.now()}-${i}-${Math.random().toString(36).slice(2, 6)}`,
          createdAt: new Date().toISOString(),
        },
        ...list.filter((item) => item.url !== rec.url),
      ];
    }
    syncRecentCards(list);
  };

  const handleRefreshStats = async () => {
    const ids = recentCards.map((r) => r.shortId).filter((x): x is string => Boolean(x));
    if (ids.length === 0) return;
    setIsRefreshingStats(true);
    try {
      const statsMap = await fetchCardStats(ids);
      const updated = recentCards.map((item) => {
        if (!item.shortId || !statsMap[item.shortId]) return item;
        return {
          ...item,
          views: statsMap[item.shortId].views,
          lastOpenedAt: statsMap[item.shortId].lastOpenedAt,
        };
      });
      syncRecentCards(updated);
    } finally {
      setIsRefreshingStats(false);
    }
  };

  const handleCopyLink = async () => {
    if (!validateForm()) return;
    setIsCreatingLink(true);
    setStatusMsg(COPY[data.lang].creatingLinkMsg);
    try {
      const { url, shortId, isShort } = await createShareLink(data, effectiveCustomDomain);
      recordRecent(url, shortId);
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

  const handleCopyRecentUrl = async (url: string) => {
    try {
      await navigator.clipboard.writeText(url);
      setStatusMsg(COPY[data.lang].copiedShortMsg);
    } catch {
      setManualUrl(url);
    }
  };

  const handleClearRecentCards = () => {
    syncRecentCards([]);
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
      const { url, shortId } = await createShareLink(data, effectiveCustomDomain);
      recordRecent(url, shortId);
      setManualUrl(url);
      if (isMobile) {
        shareViaLine(url, data.lang, data.occasion);
      } else {
        setStatusMsg(COPY[data.lang].lineDesktopMsg);
        if (popup) {
          popup.location.replace(
            `https://social-plugins.line.me/lineit/share?url=${encodeURIComponent(url)}`,
          );
        } else {
          shareViaLine(url, data.lang, data.occasion);
        }
      }
    } catch {
      popup?.close();
    } finally {
      setIsCreatingLink(false);
    }
  };

  const handleSavePng = async () => {
    if (!data.person.trim()) {
      validateForm();
      return;
    }
    if (inAppBrowser) {
      const baseUrl =
        isViewer && !canReturnToEditor
          ? window.location.href
          : encodeGiftHashLink(data, effectiveCustomDomain);
      const target = buildExternalBrowserUrl(baseUrl, { save: 'cover' });
      setStatusMsg(
        data.lang === 'en'
          ? 'Opening in your default browser to save PNG…'
          : 'กำลังเปิดในเบราว์เซอร์เริ่มต้นเพื่อบันทึกภาพ PNG…',
      );
      openInDefaultBrowser(target);
      window.setTimeout(() => {
        if (!document.hidden) {
          setIsSavingPng(true);
          void exportCardCoverPng(data, artUrl, { previewOnly: true })
            .then((dataUrl) => {
              setCopiedFallbackLink(false);
              setFallbackPngModal({ dataUrl, targetUrl: target });
              setStatusMsg('');
            })
            .catch(() => setStatusMsg(COPY[data.lang].pngErrorMsg))
            .finally(() => setIsSavingPng(false));
        }
      }, 950);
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
    if (inAppBrowser) {
      const baseUrl =
        isViewer && !canReturnToEditor
          ? window.location.href
          : encodeGiftHashLink(data, effectiveCustomDomain);
      const target = buildExternalBrowserUrl(baseUrl, { save: 'wish' });
      setWishStatus(
        data.lang === 'en'
          ? 'Opening in your default browser to save PNG…'
          : 'กำลังเปิดในเบราว์เซอร์เริ่มต้นเพื่อบันทึกภาพ PNG…',
      );
      openInDefaultBrowser(target);
      window.setTimeout(() => {
        if (!document.hidden) {
          setIsSavingWish(true);
          void exportGreetingWishPng(data, artUrl, { previewOnly: true })
            .then((dataUrl) => {
              setCopiedFallbackLink(false);
              setFallbackPngModal({ dataUrl, targetUrl: target });
              setWishStatus('');
            })
            .catch(() => setWishStatus(COPY[data.lang].pngErrorMsg))
            .finally(() => setIsSavingWish(false));
        }
      }, 950);
      return;
    }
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

  // Recipient full-screen viewer
  if (isViewer) {
    return (
      <main className="flex min-h-dvh items-center justify-center bg-[#020710] p-0">
        <div className="flex w-full justify-center">
          <GiftCard
            data={data}
            artUrl={artUrl}
            isViewer={true}
            stage={stage}
            burstKey={burstKey}
            soundEnabled={soundEnabled}
            bgmPlaying={bgmPlaying}
            enable3dTilt={false}
            isSavingWish={isSavingWish}
            wishStatus={wishStatus}
            onEnableSound={handleEnableSound}
            onToggleSound={handleToggleSound}
            onOpenGift={handleOpenGift}
            onFinishStory={handleFinishStory}
            onReplay={handleReplay}
            onSaveWish={() => {
              void handleSaveWish();
            }}
          />
        </div>

        {canReturnToEditor && (
          <button
            type="button"
            onClick={handleBackToEditor}
            className="fixed top-3 left-3 z-30 cursor-pointer rounded-full border border-[#b7a37e]/50 bg-[#081525]/95 px-3.5 py-1.5 text-xs font-medium text-[#efd5ac] backdrop-blur transition hover:border-[#f1cb94] hover:text-white"
          >
            {COPY[data.lang].editBackBtn}
          </button>
        )}

        {!canReturnToEditor && inAppBrowser && (
          <a
            href={getExternalBrowserHref(
              buildExternalBrowserUrl(
                window.location.href,
                stage === 'reveal' ? { save: 'wish' } : { open: '1' },
              ),
            )}
            rel="noopener noreferrer"
            className="fixed top-3 left-3 z-30 inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-[#f1cb94]/60 bg-[#081525]/95 px-3.5 py-1.5 text-xs font-medium text-[#ffe3ad] shadow-lg backdrop-blur transition hover:border-[#ffe3ad] hover:text-white"
          >
            <ExternalLink className="h-3.5 w-3.5" />
            {data.lang === 'en' ? 'Open in Browser' : 'เปิดในเบราว์เซอร์'}
          </a>
        )}

        {fallbackPngModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm">
            <div className="relative flex max-h-[92dvh] w-full max-w-sm flex-col items-center rounded-2xl border border-[#f1cb94]/40 bg-[#081525] p-4 text-center text-[#f5efe6] shadow-2xl">
              <button
                type="button"
                onClick={() => setFallbackPngModal(null)}
                aria-label="Close"
                className="absolute top-3 right-3 rounded-full bg-white/10 p-1.5 text-[#efd5ac] transition hover:bg-white/20"
              >
                <X className="h-4 w-4" />
              </button>
              <p className="pr-6 text-sm font-semibold text-[#ffe3ad]">
                {data.lang === 'en'
                  ? 'Long-press image to Save'
                  : 'กดค้างที่รูปด้านล่าง แล้วเลือก “บันทึกรูปภาพ”'}
              </p>
              <p className="mt-1 text-[11px] text-[#9eb1c8]">
                {data.lang === 'en'
                  ? 'Or tap ⋮ / ⋯ at top-right → Open in external browser'
                  : 'หรือแตะปุ่ม ⋮ / ⋯ มุมบนขวาของแอปแชท → เปิดในเบราว์เซอร์ภายนอก'}
              </p>
              <div className="mt-3 w-full overflow-y-auto rounded-xl border border-white/10 bg-[#040c18] p-1.5">
                <img
                  src={fallbackPngModal.dataUrl}
                  alt="nGift Card PNG"
                  className="mx-auto max-h-[55dvh] w-auto rounded-lg object-contain"
                />
              </div>
              <div className="mt-3 flex w-full gap-2">
                <a
                  href={getExternalBrowserHref(fallbackPngModal.targetUrl)}
                  rel="noopener noreferrer"
                  className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-[#d8a24a] to-[#f2cb82] px-3 py-2 text-xs font-semibold text-[#081525]"
                >
                  <ExternalLink className="h-3.5 w-3.5" />
                  {data.lang === 'en' ? 'Open in Browser' : 'เปิดในเบราว์เซอร์'}
                </a>
                <button
                  type="button"
                  onClick={() => {
                    void navigator.clipboard?.writeText(fallbackPngModal.targetUrl).then(() => {
                      setCopiedFallbackLink(true);
                    });
                  }}
                  className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-[#f1cb94]/40 bg-white/5 px-3 py-2 text-xs font-medium text-[#ffe3ad]"
                >
                  <Copy className="h-3.5 w-3.5" />
                  {copiedFallbackLink
                    ? data.lang === 'en'
                      ? 'Copied'
                      : 'คัดลอกแล้ว'
                    : data.lang === 'en'
                      ? 'Copy Link'
                      : 'คัดลอกลิงก์'}
                </button>
              </div>
            </div>
          </div>
        )}
      </main>
    );
  }

  // Require authentication on /team and /admin
  if (appMode === 'team' || appMode === 'admin') {
    if (isCheckingAuth) {
      return (
        <main className="flex min-h-dvh items-center justify-center bg-[#020710] text-sm text-[#ffe1a4]">
          {isEn ? 'Checking session…' : 'กำลังตรวจสอบสิทธิ์เข้าสู่ระบบ…'}
        </main>
      );
    }
    if (!teamUser) {
      return (
        <TeamAuthGate
          lang={data.lang}
          titleOverride={appMode === 'admin' ? 'Admin' : 'Team'}
          onChangeLang={(lang) => handleChange({ lang })}
          onAuthenticated={handleAuthenticated}
        />
      );
    }
    if (appMode === 'admin') {
      if (teamUser.role !== 'admin') {
        return (
          <main className="flex min-h-dvh flex-col items-center justify-center bg-[#020710] px-4 text-center text-[#f5efe6]">
            <div className="max-w-md rounded-3xl border border-[#2d415b] bg-[#071324] p-7">
              <Shield className="mx-auto h-10 w-10 text-amber-300" />
              <h1 className="mt-3 text-lg font-semibold text-[#fff5df]">
                {isEn ? 'Admin Access Required' : 'เฉพาะผู้ดูแลระบบ (Admin) เท่านั้น'}
              </h1>
              <p className="mt-1.5 text-xs text-[#9eb1c8]">
                {isEn
                  ? `Signed in as ${teamUser.email} (Standard User). Contact an administrator for access.`
                  : `บัญชี ${teamUser.email} ยังไม่มีสิทธิ์ Admin กรุณาติดต่อผู้ดูแลระบบ`}
              </p>
              <div className="mt-5 flex justify-center gap-2">
                <a
                  href="/team"
                  className="btn-gold rounded-full px-5 py-2 text-xs font-bold"
                >
                  {isEn ? 'Back to Team' : 'กลับไปหน้า Team'}
                </a>
                <button
                  type="button"
                  onClick={() => void handleLogout()}
                  className="cursor-pointer rounded-full border border-[#3a4f6b] px-4 py-2 text-xs text-[#ffb4b4]"
                >
                  {isEn ? 'Sign Out' : 'ออกจากระบบ'}
                </button>
              </div>
            </div>
          </main>
        );
      }
      return (
        <AdminDashboard
          user={teamUser}
          lang={data.lang}
          onChangeLang={(lang) => handleChange({ lang })}
          onLogout={() => void handleLogout()}
        />
      );
    }
  }

  return (
    <div
      style={{ background: theme.studioGlow }}
      className="min-h-svh transition-all duration-500"
    >
      {/* Public Top Navigation Bar (allows quick access to /team without typing URL) */}
      {appMode === 'public' && (
        <header className="sticky top-0 z-30 border-b border-[#22354f]/70 bg-[#040d1a]/80 backdrop-blur">
          <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-2.5 sm:px-6">
            <div className="flex items-center gap-2.5">
              <NgiftLogo className="h-7 w-auto" />
              <span className="rounded-full border border-[#3a4f6b] bg-[#0e1f36] px-2.5 py-0.5 text-[11px] font-medium text-[#aabbcf]">
                Public
              </span>
            </div>

            <nav aria-label="Primary navigation" className="flex items-center gap-2">
              <a
                href="/team"
                className="inline-flex items-center gap-1.5 rounded-full border border-[#d3ac6c]/55 bg-[#12263f] px-3.5 py-1.5 text-xs font-semibold text-[#ffe3b0] transition hover:border-[#f1cb94] hover:bg-[#1a3454] hover:text-white"
              >
                <Users className="h-3.5 w-3.5 text-[#f1cb94]" />
                {isEn ? 'Team Workspace' : 'สำหรับทีม (Team)'}
              </a>
            </nav>
          </div>
        </header>
      )}

      {/* Team Workspace Top Bar (shown ONLY on /team when signed in) */}
      {appMode === 'team' && teamUser && (
        <header className="sticky top-0 z-30 border-b border-[#22354f] bg-[#040d1a]/90 backdrop-blur">
          <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
            <div className="flex items-center gap-2.5">
              <NgiftLogo className="h-7 w-auto" />
              <span className="rounded-full border border-[#d3ac6c]/50 bg-[#1a2b42] px-2.5 py-0.5 text-[11px] font-semibold tracking-wider text-[#ffe1ac] uppercase">
                {teamUser.teamName}
              </span>
              <span className="hidden text-xs text-[#9eb1c8] sm:inline">
                {teamUser.name}
              </span>
            </div>

            <nav aria-label="Team workspace tabs" className="flex flex-wrap items-center gap-1.5">
              {(
                [
                  { id: 'studio', label: isEn ? 'Card Studio' : 'สร้างการ์ด', icon: Sparkles },
                  { id: 'bulk', label: isEn ? 'Bulk CSV' : 'สร้างจาก CSV', icon: FileSpreadsheet },
                  {
                    id: 'tracking',
                    label: isEn ? `Tracking (${recentCards.length})` : `ติดตามผล (${recentCards.length})`,
                    icon: BarChart3,
                  },
                  { id: 'support', label: isEn ? 'Support' : 'แจ้งปัญหา', icon: LifeBuoy },
                  { id: 'settings', label: isEn ? 'Settings' : 'ตั้งค่า', icon: Settings2 },
                ] as const
              ).map((tab) => {
                const Icon = tab.icon;
                const active = teamTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => {
                      setTeamTab(tab.id);
                      if (tab.id === 'tracking' && recentCards.length > 0) {
                        void handleRefreshStats();
                      }
                    }}
                    className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-medium transition ${
                      active
                        ? 'bg-[#f1cb94] text-[#0c1a2e]'
                        : 'text-[#aabbcf] hover:bg-[#10233b] hover:text-white'
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5" />
                    {tab.label}
                  </button>
                );
              })}

              {teamUser.role === 'admin' && (
                <a
                  href="/admin"
                  className="inline-flex items-center gap-1 rounded-full border border-amber-400/50 bg-amber-500/15 px-3 py-1.5 text-xs font-semibold text-amber-200 transition hover:bg-amber-500/25"
                >
                  <Shield className="h-3.5 w-3.5" />
                  Admin
                </a>
              )}

              <a
                href="/"
                className="ml-1 rounded-full border border-[#3a4f6b] px-3 py-1.5 text-xs text-[#9eb1c8] transition hover:border-[#f1cb94] hover:text-white"
              >
                {isEn ? 'Public' : 'หน้า Public'}
              </a>

              <button
                type="button"
                onClick={() => {
                  void handleLogout();
                }}
                className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-[#3a4f6b] px-3 py-1.5 text-xs text-[#ffb4b4] transition hover:border-[#ff8e8e] hover:bg-[#3a1218]/40"
              >
                <LogOut className="h-3.5 w-3.5" />
                {isEn ? 'Sign Out' : 'ออกจากระบบ'}
              </button>
            </nav>
          </div>
        </header>
      )}

      {/* Main Content */}
      {appMode === 'team' && teamTab === 'bulk' ? (
        <main className="px-4 py-8 sm:px-6">
          <BulkCsvPanel
            baseData={data}
            customDomain={effectiveCustomDomain}
            onCardsCreated={handleBulkCardsCreated}
          />
        </main>
      ) : appMode === 'team' && teamTab === 'tracking' ? (
        <main className="px-4 py-8 sm:px-6">
          <TrackingDashboard
            lang={data.lang}
            records={recentCards}
            isRefreshing={isRefreshingStats}
            onRefreshStats={() => {
              void handleRefreshStats();
            }}
            onClearAll={handleClearRecentCards}
          />
        </main>
      ) : appMode === 'team' && teamTab === 'support' ? (
        <main className="px-4 py-8 sm:px-6">
          <SupportBoardPanel lang={data.lang} />
        </main>
      ) : appMode === 'team' && teamTab === 'settings' && teamUser ? (
        <main className="px-4 py-8 sm:px-6">
          <TeamSettingsPanel
            user={teamUser}
            data={data}
            teamConfig={teamConfig}
            onUpdateTeamConfig={handleUpdateTeamConfig}
            onApplyCloudBrandKit={handleApplyCloudBrandKit}
          />
        </main>
      ) : (
        <main className="flex min-h-[calc(100svh-57px)] flex-col items-center justify-center gap-10 px-[6%] py-8 md:flex-row md:items-start md:gap-[clamp(28px,6vw,96px)] md:px-[5%] md:py-10">
          <CardEditor
            mode={appMode === 'team' ? 'team' : 'public'}
            data={data}
            statusMsg={statusMsg}
            manualUrl={manualUrl}
            isCreatingLink={isCreatingLink}
            isSavingPng={isSavingPng}
            hasBrandKit={hasBrandKit}
            recentCards={appMode === 'team' ? recentCards : []}
            onChange={handleChange}
            onDesignChange={handleDesignChange}
            onStatusMsg={setStatusMsg}
            onSaveBrandKit={handleSaveBrandKit}
            onClearBrandKit={handleClearBrandKit}
            onCopyRecentUrl={(url) => {
              void handleCopyRecentUrl(url);
            }}
            onClearRecentCards={handleClearRecentCards}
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

          <div className="hidden md:sticky md:top-[84px] md:block">
            <GiftCard
              data={data}
              artUrl={artUrl}
              isViewer={false}
              stage={stage}
              burstKey={burstKey}
              soundEnabled={soundEnabled}
              bgmPlaying={bgmPlaying}
              enable3dTilt={appMode === 'team' ? teamConfig.enable3dTilt : false}
              isSavingWish={isSavingWish}
              wishStatus={wishStatus}
              onEnableSound={handleEnableSound}
              onToggleSound={handleToggleSound}
              onOpenGift={handleOpenGift}
              onFinishStory={handleFinishStory}
              onReplay={handleReplay}
              onSaveWish={() => {
                void handleSaveWish();
              }}
            />
          </div>
        </main>
      )}
    </div>
  );
}

export default App;
