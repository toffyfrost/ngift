import { useEffect, useRef, useState } from 'react';
import { Mic, Pause, Play, RotateCcw, Square, Trash2, Volume2 } from 'lucide-react';
import { COPY, type CardLanguage } from '../types/card';

interface VoiceRecorderProps {
  lang: CardLanguage;
  voiceAudio?: string;
  voiceDuration?: number;
  onChange: (audio: string, duration?: number) => void;
}

const MAX_RECORD_SECONDS = 45;
const MAX_AUDIO_DATA_URL_CHARS = 1_050_000;

function pickSupportedMimeType(): string {
  if (typeof MediaRecorder === 'undefined') return '';
  const candidates = [
    'audio/webm;codecs=opus',
    'audio/mp4;codecs=mp4a.40.2',
    'audio/mp4',
    'audio/webm',
    'audio/ogg;codecs=opus',
  ];
  for (const type of candidates) {
    if (MediaRecorder.isTypeSupported(type)) return type;
  }
  return '';
}

function formatTime(sec: number): string {
  const safe = Math.max(0, Math.floor(sec));
  const m = Math.floor(safe / 60);
  const s = safe % 60;
  return `${m}:${String(s).padStart(2, '0')}`;
}

function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      if (typeof reader.result === 'string') {
        resolve(reader.result);
      } else {
        reject(new Error('Failed to encode audio'));
      }
    };
    reader.onerror = () => reject(reader.error ?? new Error('Read error'));
    reader.readAsDataURL(blob);
  });
}

export function VoiceRecorder({
  lang,
  voiceAudio,
  voiceDuration,
  onChange,
}: VoiceRecorderProps) {
  const copy = COPY[lang];

  const [isRecording, setIsRecording] = useState(false);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [levels, setLevels] = useState<number[]>([0.2, 0.35, 0.5, 0.35, 0.2, 0.35, 0.5, 0.3]);
  const [errorMsg, setErrorMsg] = useState('');

  const [isPlaying, setIsPlaying] = useState(false);
  const [playProgress, setPlayProgress] = useState(0);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<number | null>(null);
  const startTimeRef = useRef<number>(0);
  const meterRafRef = useRef<number | null>(null);
  const meterCtxRef = useRef<AudioContext | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  const cleanupRecordingResources = () => {
    if (timerRef.current !== null) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
    if (meterRafRef.current !== null) {
      window.cancelAnimationFrame(meterRafRef.current);
      meterRafRef.current = null;
    }
    if (meterCtxRef.current) {
      void meterCtxRef.current.close().catch(() => {});
      meterCtxRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
  };

  useEffect(() => {
    return () => {
      cleanupRecordingResources();
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current = null;
      }
    };
  }, []);

  // Reset preview audio player whenever voiceAudio changes
  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current = null;
    }
    setIsPlaying(false);
    setPlayProgress(0);
  }, [voiceAudio]);

  const startRecording = async () => {
    setErrorMsg('');
    if (
      typeof navigator === 'undefined' ||
      !navigator.mediaDevices?.getUserMedia ||
      typeof MediaRecorder === 'undefined'
    ) {
      setErrorMsg(copy.voiceUnsupportedMsg);
      return;
    }

    // Stop any preview playback first
    if (audioRef.current) {
      audioRef.current.pause();
      setIsPlaying(false);
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
        },
      });
      streamRef.current = stream;

      const mimeType = pickSupportedMimeType();
      const options: MediaRecorderOptions = { audioBitsPerSecond: 32_000 };
      if (mimeType) options.mimeType = mimeType;

      const recorder = new MediaRecorder(stream, options);
      mediaRecorderRef.current = recorder;
      chunksRef.current = [];
      startTimeRef.current = Date.now();
      setElapsedSec(0);
      setIsRecording(true);

      // Setup live waveform visualizer
      try {
        const AudioCtx =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
        if (AudioCtx) {
          const ctx = new AudioCtx();
          meterCtxRef.current = ctx;
          const source = ctx.createMediaStreamSource(stream);
          const analyser = ctx.createAnalyser();
          analyser.fftSize = 64;
          source.connect(analyser);
          const dataArray = new Uint8Array(analyser.frequencyBinCount);

          const updateMeter = () => {
            analyser.getByteFrequencyData(dataArray);
            const bars: number[] = [];
            for (let i = 0; i < 8; i++) {
              const sample = dataArray[i * 2 + 1] ?? 0;
              bars.push(Math.max(0.18, Math.min(1, sample / 170)));
            }
            setLevels(bars);
            meterRafRef.current = window.requestAnimationFrame(updateMeter);
          };
          meterRafRef.current = window.requestAnimationFrame(updateMeter);
        }
      } catch {
        // Non-critical visualizer fallback
      }

      recorder.ondataavailable = (ev) => {
        if (ev.data && ev.data.size > 0) {
          chunksRef.current.push(ev.data);
        }
      };

      recorder.onstop = async () => {
        const recordedDuration = Math.max(
          1,
          Math.min(MAX_RECORD_SECONDS, Math.round((Date.now() - startTimeRef.current) / 1000)),
        );
        cleanupRecordingResources();
        setIsRecording(false);

        const finalType = recorder.mimeType || mimeType || 'audio/webm';
        const blob = new Blob(chunksRef.current, { type: finalType });
        chunksRef.current = [];

        if (blob.size === 0) return;

        try {
          const dataUrl = await blobToDataUrl(blob);
          if (dataUrl.length > MAX_AUDIO_DATA_URL_CHARS) {
            setErrorMsg(copy.voiceTooLargeMsg);
            return;
          }
          onChange(dataUrl, recordedDuration);
        } catch {
          setErrorMsg(copy.voiceUnsupportedMsg);
        }
      };

      recorder.start(250);

      timerRef.current = window.setInterval(() => {
        const sec = Math.floor((Date.now() - startTimeRef.current) / 1000);
        setElapsedSec(sec);
        if (sec >= MAX_RECORD_SECONDS && recorder.state === 'recording') {
          recorder.stop();
        }
      }, 250);
    } catch {
      cleanupRecordingResources();
      setIsRecording(false);
      setErrorMsg(copy.voiceDeniedMsg);
    }
  };

  const stopRecording = () => {
    const recorder = mediaRecorderRef.current;
    if (recorder && recorder.state === 'recording') {
      recorder.stop();
    }
  };

  const togglePlayback = () => {
    if (!voiceAudio) return;

    if (!audioRef.current) {
      const audio = new Audio(voiceAudio);
      audio.onended = () => {
        setIsPlaying(false);
        setPlayProgress(0);
      };
      audio.ontimeupdate = () => {
        if (audio.duration && Number.isFinite(audio.duration)) {
          setPlayProgress(audio.currentTime / audio.duration);
        }
      };
      audioRef.current = audio;
    }

    const audio = audioRef.current;
    if (isPlaying) {
      audio.pause();
      setIsPlaying(false);
    } else {
      audio
        .play()
        .then(() => setIsPlaying(true))
        .catch(() => setIsPlaying(false));
    }
  };

  const handleDelete = () => {
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current = null;
    }
    setIsPlaying(false);
    setPlayProgress(0);
    setErrorMsg('');
    onChange('', undefined);
  };

  return (
    <div className="mt-4 rounded-2xl border border-[#977b50]/40 bg-[#0a1729] px-4 py-3.5">
      <div className="flex items-center justify-between gap-2">
        <div className="inline-flex items-center gap-2 text-sm font-medium text-[#ffda9d]">
          <Mic className="h-4 w-4 shrink-0 text-[#f1cb94]" />
          <span>{copy.voiceLegend}</span>
        </div>
        {isRecording && (
          <span className="inline-flex items-center gap-1.5 rounded-full bg-rose-500/20 px-2.5 py-0.5 text-xs font-semibold text-rose-300 tabular-nums">
            <span className="h-2 w-2 animate-pulse rounded-full bg-rose-400" />
            {formatTime(elapsedSec)} / {formatTime(MAX_RECORD_SECONDS)}
          </span>
        )}
      </div>

      {/* Idle State (No Recording Yet) */}
      {!isRecording && !voiceAudio && (
        <div className="mt-3">
          <button
            type="button"
            onClick={() => void startRecording()}
            className="inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl border border-[#d3ac6c]/55 bg-[#12263f] px-4 py-2.5 text-sm font-medium text-[#ffe3b0] transition hover:border-[#f1cb94] hover:bg-[#193354] active:scale-[0.99]"
          >
            <Mic className="h-4 w-4 text-[#f1cb94]" />
            {copy.voiceRecordBtn}
          </button>
        </div>
      )}

      {/* Actively Recording State */}
      {isRecording && (
        <div className="mt-3 space-y-3">
          <div className="flex items-center justify-between gap-3 rounded-xl border border-rose-400/35 bg-rose-950/25 px-3.5 py-2.5">
            <div className="text-xs text-rose-200">{copy.voiceRecordingHint}</div>
            <div className="flex h-6 items-center gap-1" aria-hidden="true">
              {levels.map((lvl, idx) => (
                <span
                  key={idx}
                  style={{ height: `${Math.round(lvl * 22)}px` }}
                  className="w-1 rounded-full bg-[#f6ce8b] transition-all duration-75"
                />
              ))}
            </div>
          </div>

          <button
            type="button"
            onClick={stopRecording}
            className="inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-rose-500 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-rose-400 active:scale-[0.99]"
          >
            <Square className="h-3.5 w-3.5 fill-current" />
            {copy.voiceStopBtn}
          </button>
        </div>
      )}

      {/* Recorded Preview State */}
      {!isRecording && voiceAudio && (
        <div className="mt-3 space-y-2.5">
          <div className="flex items-center gap-3 rounded-xl border border-[#3a4f69] bg-[#0e1f36] px-3 py-2.5">
            <button
              type="button"
              onClick={togglePlayback}
              aria-label={isPlaying ? copy.voicePauseBtn : copy.voicePlayBtn}
              className="flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-full bg-[#f1cb94] text-[#0c1a2e] shadow transition hover:brightness-105"
            >
              {isPlaying ? (
                <Pause className="h-4 w-4 fill-current" />
              ) : (
                <Play className="ml-0.5 h-4 w-4 fill-current" />
              )}
            </button>

            <div className="min-w-0 flex-1">
              <div className="flex items-center justify-between text-xs text-[#ffe3b0]">
                <span className="inline-flex items-center gap-1 font-medium">
                  <Volume2 className="h-3.5 w-3.5 text-[#f1cb94]" />
                  {isPlaying ? copy.voicePauseBtn : copy.voicePlayBtn}
                </span>
                <span className="text-[#9fb2c9] tabular-nums">
                  {formatTime(voiceDuration ?? 0)}
                </span>
              </div>
              <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-[#1d324c]">
                <div
                  style={{ width: `${Math.round(playProgress * 100)}%` }}
                  className="h-full rounded-full bg-gradient-to-r from-[#d3ac6c] to-[#ffe1ac] transition-all duration-100"
                />
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-[11px] text-emerald-300/90">{copy.voiceReadyHint}</span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => void startRecording()}
                className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-[#425973] bg-[#13263d] px-2.5 py-1 text-xs font-medium text-[#dce6f5] transition hover:border-[#f1cb94] hover:text-white"
              >
                <RotateCcw className="h-3 w-3" />
                {copy.voiceReRecordBtn}
              </button>
              <button
                type="button"
                onClick={handleDelete}
                className="inline-flex cursor-pointer items-center gap-1 rounded-full px-2 py-1 text-xs text-[#94a7be] transition hover:text-rose-300"
              >
                <Trash2 className="h-3.5 w-3.5" />
                {copy.voiceDeleteBtn}
              </button>
            </div>
          </div>
        </div>
      )}

      {errorMsg && (
        <p role="alert" className="mt-2 text-xs text-rose-300">
          {errorMsg}
        </p>
      )}
    </div>
  );
}
