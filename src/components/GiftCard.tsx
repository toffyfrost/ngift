import { useEffect, useRef, useState, type MouseEvent } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Download, Music2, RotateCcw, Volume2, VolumeX } from 'lucide-react';
import {
  COPY,
  DEMO_DATA,
  MASCOT_ICONS,
  OCCASION_THEMES,
  type CardData,
  type CardStage,
} from '../types/card';
import { StarfieldCanvas } from './StarfieldCanvas';

interface GiftCardProps {
  data: CardData;
  artUrl: string;
  isViewer: boolean;
  stage: CardStage;
  burstKey: number;
  soundEnabled: boolean;
  bgmPlaying: boolean;
  enable3dTilt?: boolean;
  isSavingWish: boolean;
  wishStatus: string;
  onEnableSound: () => void;
  onToggleSound: () => void;
  onOpenGift: () => void;
  onFinishStory: () => void;
  onReplay: () => void;
  onSaveWish: () => void;
}

export function GiftCard({
  data,
  artUrl,
  isViewer,
  stage,
  burstKey,
  soundEnabled,
  bgmPlaying,
  enable3dTilt = false,
  isSavingWish,
  wishStatus,
  onEnableSound,
  onToggleSound,
  onOpenGift,
  onFinishStory,
  onReplay,
  onSaveWish,
}: GiftCardProps) {
  const copy = COPY[data.lang];
  const theme = OCCASION_THEMES[data.occasion];
  const demo = DEMO_DATA[data.lang];
  const displayName = data.person.trim() || demo.person;
  const displayOrg = data.org.trim() || demo.org;
  const displayRep = data.rep.trim() || demo.rep;
  const storyLines = data.lang === 'en' ? theme.storyLinesEn : theme.storyLinesTh;
  const defaultGreeting = data.lang === 'en' ? theme.defaultGreetingEn : theme.defaultGreetingTh;
  const displayGreeting =
    data.greetingMode === 'custom' && data.customMessage.trim()
      ? data.customMessage.trim()
      : defaultGreeting;
  const isLongHeader = displayName.length + displayOrg.length > 50;

  const logoSrc = data.design.logo || '/ngift-logo.svg';
  const logoScale = (data.design.logoSize || 100) / 100;
  const frontLogoWidth = Math.round(158 * logoScale);
  const endLogoWidth = Math.round(142 * logoScale);
  const mascot = MASCOT_ICONS[data.design.icon] || '';

  const [storyIndex, setStoryIndex] = useState(0);
  const [tilt, setTilt] = useState({ rx: 0, ry: 0 });
  const videoRef = useRef<HTMLVideoElement | null>(null);

  // Play ambient motion video on the cover (respecting prefers-reduced-motion)
  useEffect(() => {
    const vid = videoRef.current;
    if (!vid) return;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced) {
      vid.pause();
      return;
    }
    vid.play().catch(() => {
      // Autoplay blocked by battery-saver mode; static glow remains visible
    });
  }, []);

  useEffect(() => {
    if (stage !== 'story') {
      setStoryIndex(0);
      return;
    }

    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced) {
      onFinishStory();
      return;
    }

    setStoryIndex(0);
    const timers: number[] = [];
    storyLines.forEach((_, idx) => {
      if (idx > 0) {
        timers.push(window.setTimeout(() => setStoryIndex(idx), idx * 3200));
      }
    });
    timers.push(window.setTimeout(onFinishStory, storyLines.length * 3200 + 600));

    return () => {
      timers.forEach((id) => window.clearTimeout(id));
    };
  }, [stage, storyLines, onFinishStory]);

  const isOpened = stage !== 'front';

  const handleMouseMove = (e: MouseEvent<HTMLElement>) => {
    if (!enable3dTilt || isViewer) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width - 0.5;
    const py = (e.clientY - rect.top) / rect.height - 0.5;
    setTilt({ rx: -py * 8, ry: px * 8 });
  };

  const handleMouseLeave = () => {
    if (tilt.rx !== 0 || tilt.ry !== 0) setTilt({ rx: 0, ry: 0 });
  };

  return (
    <motion.section
      aria-label="Interactive Gift Card"
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      animate={
        enable3dTilt && !isViewer
          ? { rotateX: tilt.rx, rotateY: tilt.ry }
          : { rotateX: 0, rotateY: 0 }
      }
      transition={{ type: 'spring', stiffness: 220, damping: 20 }}
      style={{
        backgroundColor: theme.cardBg,
        transformPerspective: 1000,
      }}
      className={
        isViewer
          ? 'relative isolate h-dvh min-h-[600px] w-full max-w-[620px] overflow-hidden text-center transition-colors duration-500'
          : 'relative isolate h-[min(86svh,790px)] min-h-[610px] w-[min(39vw,430px)] overflow-hidden rounded-[24px] text-center shadow-[0_26px_70px_rgba(0,0,0,0.55),0_0_0_1px_rgba(200,152,83,0.28)] transition-colors duration-500'
      }
    >
      {/* Cinematic Pre-Open Motion Video Layer */}
      <motion.video
        ref={videoRef}
        src="/intro-motion.mp4"
        autoPlay
        loop
        muted
        playsInline
        preload="auto"
        aria-hidden="true"
        animate={{ opacity: isOpened ? 0.3 : 0.85 }}
        transition={{ duration: 1.2, ease: 'easeOut' }}
        className="pointer-events-none absolute inset-0 -z-30 h-full w-full object-cover mix-blend-screen"
      />

      {/* Background Gift Artwork */}
      <motion.div
        aria-hidden="true"
        className="gift-art-mask absolute inset-0 -z-20 bg-no-repeat"
        style={{
          backgroundImage: `url("${artUrl}")`,
          backgroundPosition: 'center calc(50% + 42px)',
          backgroundSize: isOpened ? '100% auto' : 'min(100%, 59svh) auto',
        }}
        animate={{
          opacity: isOpened ? 0.14 : 1,
          scale: isOpened ? 1.6 : 1,
        }}
        transition={{ duration: 1.4, ease: [0.22, 1, 0.36, 1] }}
      />

      {/* Golden opening flash */}
      <AnimatePresence>
        {isOpened && (
          <motion.div
            key={`flash-${burstKey}`}
            aria-hidden="true"
            initial={{ opacity: 0 }}
            animate={{ opacity: [0, 0.9, 0] }}
            transition={{ duration: 1.5, ease: 'easeOut' }}
            className="pointer-events-none absolute inset-0 z-10"
            style={{
              background:
                'radial-gradient(ellipse, #fff8d9 0%, rgba(255,195,99,0.52) 22%, transparent 68%)',
            }}
          />
        )}
      </AnimatePresence>

      {/* Ambient Stardust + Confetti Burst */}
      <StarfieldCanvas burstKey={burstKey} />

      {/* Subtle Gold Hairline Border */}
      <div
        aria-hidden="true"
        style={{ borderColor: theme.frameColor }}
        className="card-gold-frame absolute inset-[13px] z-20"
      />

      {/* Sound On/Off Pill Button */}
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          onToggleSound();
        }}
        aria-label={soundEnabled && bgmPlaying ? copy.soundOffLabel : copy.soundOnLabel}
        title={soundEnabled && bgmPlaying ? copy.soundOffLabel : copy.soundOnLabel}
        className="absolute top-5 right-5 z-30 inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-[#d3ac6c]/45 bg-[#081525]/75 px-3 py-1.5 text-[11px] font-medium text-[#f6d59c] backdrop-blur-md transition hover:border-[#f1cb94] hover:text-white"
      >
        {soundEnabled && bgmPlaying ? (
          <>
            <Volume2 className="h-3.5 w-3.5 text-[#f6d59c]" />
            <span>{copy.soundOffLabel}</span>
          </>
        ) : soundEnabled ? (
          <>
            <Volume2 className="h-3.5 w-3.5 text-[#f6d59c]/80" />
            <span>{copy.soundOnLabel}</span>
          </>
        ) : (
          <>
            <VolumeX className="h-3.5 w-3.5 opacity-65" />
            <span className="opacity-80">{copy.soundOnLabel}</span>
          </>
        )}
      </button>

      {/* Card Stages */}
      <AnimatePresence mode="wait">
        {stage === 'front' && (
          <motion.div
            key="front"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0, scale: 0.96 }}
            transition={{ duration: 0.45 }}
            onClick={onOpenGift}
            className="absolute inset-0 z-10 flex cursor-pointer flex-col items-center px-[9%]"
            style={{
              background: isLongHeader
                ? `linear-gradient(${theme.cardBg} 4%, ${theme.cardBg}eb 30%, transparent 55%, ${theme.cardBg} 98%)`
                : `linear-gradient(${theme.cardBg} 0%, ${theme.cardBg}bd 16%, transparent 36%, transparent 72%, ${theme.cardBg} 98%)`,
            }}
          >
            <motion.div
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6 }}
              className="mt-[clamp(28px,5svh,52px)] flex max-w-[92%] justify-center"
            >
              <img
                src={logoSrc}
                alt={data.design.logo ? 'Sender logo' : 'ngift'}
                draggable={false}
                style={{ width: `${frontLogoWidth}px` }}
                className="h-auto max-w-full select-none object-contain"
              />
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.1 }}
              className={`font-script text-[#ffe1ac] drop-shadow-[0_2px_20px_rgba(247,190,116,0.3)] ${
                isLongHeader ? 'my-2 text-[36px]' : 'my-2.5 text-[clamp(38px,5.6svh,54px)]'
              } leading-tight`}
            >
              {theme.scriptFront}
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.18 }}
              className="max-w-full"
            >
              <div
                className={`font-medium leading-snug text-[#fff5df] drop-shadow-[0_1px_10px_rgba(2,9,20,0.9)] [text-wrap:balance] ${
                  isLongHeader ? 'text-lg' : 'text-[clamp(20px,3svh,27px)]'
                }`}
              >
                {displayName}
              </div>
              <div
                className={`mt-1.5 text-[#d5deeb] drop-shadow-[0_1px_10px_rgba(2,9,20,0.9)] [text-wrap:balance] ${
                  isLongHeader ? 'text-sm' : 'text-[15px]'
                }`}
              >
                {displayOrg}
              </div>
            </motion.div>

            <div className="mt-auto mb-[max(4.5svh,28px)] flex flex-col items-center gap-2.5">
              {/* Sound Prompt Banner before opening */}
              <AnimatePresence>
                {!bgmPlaying && (
                  <motion.button
                    key="sound-prompt"
                    type="button"
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -4 }}
                    transition={{ duration: 0.45, delay: 0.25 }}
                    onClick={(e) => {
                      e.stopPropagation();
                      onEnableSound();
                    }}
                    className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-[#f1cb94]/45 bg-[#081525]/75 px-3.5 py-1.5 text-xs font-medium text-[#ffe6b8] shadow-[0_6px_20px_rgba(0,0,0,0.45)] backdrop-blur-md transition hover:border-[#f1cb94] hover:bg-[#10243d]/85"
                  >
                    <Music2 className="h-3.5 w-3.5 animate-pulse text-[#f1cb94]" />
                    <span>{copy.soundPrompt}</span>
                  </motion.button>
                )}
              </AnimatePresence>

              <motion.button
                type="button"
                whileHover={{ scale: 1.03 }}
                whileTap={{ scale: 0.96 }}
                onClick={(e) => {
                  e.stopPropagation();
                  onOpenGift();
                }}
                className="btn-gold min-w-[210px] cursor-pointer rounded-full px-7 py-3.5 text-[15px] font-semibold tracking-wide transition"
              >
                {copy.openBtn}
              </motion.button>
            </div>
          </motion.div>
        )}

        {stage === 'story' && (
          <motion.div
            key="story"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.45 }}
            className="absolute inset-0 z-10 flex flex-col items-center justify-center px-[9%]"
            style={{ background: theme.revealBg }}
          >
            <AnimatePresence mode="wait">
              <motion.p
                key={`line-${storyIndex}`}
                initial={{ opacity: 0, y: 18 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -14 }}
                transition={{ duration: 0.75, ease: [0.22, 1, 0.36, 1] }}
                className="whitespace-pre-line text-[clamp(22px,3.8svh,32px)] leading-[1.7] font-normal text-[#fff5df] drop-shadow-[0_3px_20px_rgba(0,0,0,0.85)]"
              >
                {storyLines[storyIndex]}
              </motion.p>
            </AnimatePresence>

            <button
              type="button"
              onClick={onFinishStory}
              className="absolute right-6 bottom-6 cursor-pointer rounded-full px-4 py-2 text-sm text-[#efd5ac]/85 transition hover:text-[#fff2d2]"
            >
              {copy.skipBtn}
            </button>
          </motion.div>
        )}

        {stage === 'reveal' && (
          <motion.div
            key="reveal"
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
            className="absolute inset-0 z-10 flex flex-col items-center overflow-y-auto px-[8%] py-10"
            style={{ background: theme.revealBg }}
          >
            <div className="my-auto flex w-full flex-col items-center">
              <div className="font-script whitespace-nowrap text-[clamp(38px,6svh,54px)] leading-tight text-[#ffe1ac] drop-shadow-[0_2px_20px_rgba(247,190,116,0.3)]">
                {theme.scriptEnd}
              </div>

              {theme.heroDisplay === '2027' ? (
                <div className="font-display text-gold-metallic -mt-1 mb-2 text-[clamp(84px,14svh,128px)] leading-[0.9] font-medium tracking-[-0.04em] [font-variant-numeric:lining-nums]">
                  {theme.heroDisplay}
                </div>
              ) : (
                <div className="my-2 text-5xl text-[#f6ce8b]">{theme.heroDisplay}</div>
              )}

              {/* Gold hairline ornament */}
              <div
                aria-hidden="true"
                className="my-2 flex items-center gap-3 text-base text-[#efc485]"
              >
                <span className="h-px w-16 bg-gradient-to-r from-transparent to-[#cba46c]" />
                <span>✦</span>
                <span className="h-px w-16 bg-gradient-to-l from-transparent to-[#cba46c]" />
              </div>

              {/* Animated Mascot Emoji */}
              {mascot && (
                <motion.div
                  initial={{ opacity: 0, scale: 0.2, y: 14, rotate: -18 }}
                  animate={{ opacity: 1, scale: 1, y: 0, rotate: 0 }}
                  transition={{ type: 'spring', stiffness: 320, damping: 16, delay: 0.25 }}
                  className="mb-2 text-[44px] leading-snug"
                >
                  {mascot}
                </motion.div>
              )}

              <div className="mt-1 text-[clamp(20px,2.8svh,26px)] font-medium leading-snug text-[#fff5df] [text-wrap:balance]">
                {displayName}
              </div>
              <div className="mt-1 text-[15px] text-[#d5deeb] [text-wrap:balance]">
                {displayOrg}
              </div>

              <p className="my-5 whitespace-pre-line text-[clamp(15px,2.05svh,18px)] leading-[1.75] text-[#f8f2e9] [text-wrap:balance]">
                {displayGreeting}
              </p>

              <small className="text-[14px] text-[#c4cddd]">{copy.signOff}</small>
              <strong className="mt-1 text-[21px] font-medium text-[#f6ce8b]">
                {displayRep}
              </strong>

              <div className="mt-4 flex max-w-[92%] justify-center">
                <img
                  src={logoSrc}
                  alt={data.design.logo ? 'Sender logo' : 'ngift'}
                  draggable={false}
                  style={{ width: `${endLogoWidth}px` }}
                  className="h-auto max-w-full select-none object-contain opacity-95"
                />
              </div>

              {/* Save Greeting PNG Button */}
              <motion.button
                type="button"
                whileHover={{ scale: 1.03 }}
                whileTap={{ scale: 0.96 }}
                disabled={isSavingWish}
                onClick={onSaveWish}
                className="btn-gold mt-5 inline-flex cursor-pointer items-center gap-2 rounded-full px-6 py-2.5 text-sm font-bold transition disabled:cursor-wait disabled:opacity-60"
              >
                <Download className="h-4 w-4" />
                {isSavingWish ? copy.savingPngBtn : copy.saveWishBtn}
              </motion.button>

              {wishStatus && (
                <div role="status" className="mt-2 text-xs text-[#ffe1a4]">
                  {wishStatus}
                </div>
              )}

              <button
                type="button"
                onClick={onReplay}
                className="mt-3 inline-flex cursor-pointer items-center gap-1.5 rounded-full px-3.5 py-1.5 text-[13px] text-[#bbc6d4] transition hover:text-[#fff2d2]"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                {copy.replayBtn}
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.section>
  );
}
