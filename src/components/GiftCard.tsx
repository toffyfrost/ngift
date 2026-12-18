import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { RotateCcw } from 'lucide-react';
import { COPY, DEMO_DATA, type CardData, type CardStage } from '../types/card';
import { NgiftLogo } from './NgiftLogo';
import { StarfieldCanvas } from './StarfieldCanvas';

interface GiftCardProps {
  data: CardData;
  isViewer: boolean;
  stage: CardStage;
  burstKey: number;
  onOpenGift: () => void;
  onFinishStory: () => void;
  onReplay: () => void;
}

export function GiftCard({
  data,
  isViewer,
  stage,
  burstKey,
  onOpenGift,
  onFinishStory,
  onReplay,
}: GiftCardProps) {
  const copy = COPY[data.lang];
  const demo = DEMO_DATA[data.lang];
  const displayName = data.person.trim() || demo.person;
  const displayOrg = data.org.trim() || demo.org;
  const displayRep = data.rep.trim() || demo.rep;
  const displayGreeting = data.customMessage.trim() || copy.defaultGreeting;
  const isLongHeader = displayName.length + displayOrg.length > 50;

  const [storyIndex, setStoryIndex] = useState(0);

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
    copy.storyLines.forEach((_, idx) => {
      if (idx > 0) {
        timers.push(window.setTimeout(() => setStoryIndex(idx), idx * 3200));
      }
    });
    timers.push(window.setTimeout(onFinishStory, copy.storyLines.length * 3200 + 600));

    return () => {
      timers.forEach((id) => window.clearTimeout(id));
    };
  }, [stage, copy.storyLines, onFinishStory]);

  const isOpened = stage !== 'front';

  return (
    <section
      aria-label="New Year 2027 Gift Card"
      className={
        isViewer
          ? 'relative isolate h-dvh min-h-[600px] w-full max-w-[620px] overflow-hidden bg-[#040b17] text-center'
          : 'relative isolate h-[min(86svh,790px)] min-h-[610px] w-[min(39vw,430px)] overflow-hidden rounded-[24px] bg-[#040b17] text-center shadow-[0_26px_70px_rgba(0,0,0,0.55),0_0_0_1px_rgba(200,152,83,0.28)]'
      }
    >
      {/* Background Gift Artwork */}
      <motion.div
        aria-hidden="true"
        className="gift-art-mask absolute inset-0 -z-20 bg-cover bg-no-repeat"
        style={{
          backgroundImage: 'url(/gift.webp)',
          backgroundPosition: 'center 58%',
          backgroundSize: '100% auto',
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
      <div aria-hidden="true" className="card-gold-frame absolute inset-[13px] z-20" />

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
                ? 'linear-gradient(#030a17 4%, rgba(3,10,23,0.92) 30%, transparent 55%, #030a17 98%)'
                : 'linear-gradient(#030a17 0%, rgba(3,10,23,0.74) 16%, transparent 36%, transparent 72%, #030a17 98%)',
            }}
          >
            <motion.div
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6 }}
              className="mt-[clamp(28px,5svh,52px)]"
            >
              <NgiftLogo className="h-9 w-auto sm:h-10" />
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.1 }}
              className={`font-script text-[#ffe1ac] drop-shadow-[0_2px_20px_rgba(247,190,116,0.3)] ${
                isLongHeader ? 'my-2 text-[36px]' : 'my-3 text-[clamp(40px,5.8svh,56px)]'
              } leading-tight`}
            >
              {copy.occasionFront}
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.18 }}
              className="max-w-full"
            >
              <div
                className={`font-medium leading-snug text-[#fff5df] [text-wrap:balance] ${
                  isLongHeader ? 'text-lg' : 'text-[clamp(20px,3svh,27px)]'
                }`}
              >
                {displayName}
              </div>
              <div
                className={`mt-1.5 text-[#d5deeb] [text-wrap:balance] ${
                  isLongHeader ? 'text-sm' : 'text-[15px]'
                }`}
              >
                {displayOrg}
              </div>
            </motion.div>

            <motion.button
              type="button"
              whileHover={{ scale: 1.03 }}
              whileTap={{ scale: 0.96 }}
              onClick={(e) => {
                e.stopPropagation();
                onOpenGift();
              }}
              className="btn-gold mt-auto mb-[max(5.5svh,34px)] min-w-[210px] cursor-pointer rounded-full px-7 py-3.5 text-[15px] font-semibold tracking-wide transition"
            >
              {copy.openBtn}
            </motion.button>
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
            style={{
              background:
                'radial-gradient(ellipse at 50% 42%, rgba(22,45,73,0.68), transparent 76%)',
            }}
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
                {copy.storyLines[storyIndex]}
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
            className="absolute inset-0 z-10 flex flex-col items-center justify-safe-center overflow-y-auto px-[8%] py-9"
            style={{
              background:
                'radial-gradient(ellipse at 50% 40%, rgba(16,36,59,0.52), rgba(2,8,20,0.82))',
            }}
          >
            <div className="my-auto flex w-full flex-col items-center">
              <div className="font-script whitespace-nowrap text-[clamp(38px,6svh,56px)] leading-tight text-[#ffe1ac] drop-shadow-[0_2px_20px_rgba(247,190,116,0.3)]">
                {copy.occasionEnd}
              </div>

              <div className="font-display text-gold-metallic -mt-1 mb-2 text-[clamp(84px,14svh,132px)] leading-[0.9] font-medium tracking-[-0.04em] [font-variant-numeric:lining-nums]">
                2027
              </div>

              {/* Gold hairline ornament */}
              <div
                aria-hidden="true"
                className="my-2 flex items-center gap-3 text-base text-[#efc485]"
              >
                <span className="h-px w-16 bg-gradient-to-r from-transparent to-[#cba46c]" />
                <span>✦</span>
                <span className="h-px w-16 bg-gradient-to-l from-transparent to-[#cba46c]" />
              </div>

              <div className="mt-2 text-[clamp(20px,2.8svh,26px)] font-medium leading-snug text-[#fff5df] [text-wrap:balance]">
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

              <div className="mt-5">
                <NgiftLogo className="h-8 w-auto opacity-95" />
              </div>

              <button
                type="button"
                onClick={onReplay}
                className="mt-4 inline-flex cursor-pointer items-center gap-1.5 rounded-full px-3.5 py-1.5 text-[13px] text-[#bbc6d4] transition hover:text-[#fff2d2]"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                {copy.replayBtn}
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}
