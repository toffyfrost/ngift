import {
  DEFAULT_DESIGN,
  FIELD_LIMITS,
  OCCASION_LIST,
  OCCASION_THEMES,
  type CardData,
  type CardDesign,
  type CardLanguage,
  type CardOccasion,
} from '../types/card';
import type { BrandKitPreset } from './storage';

interface EncodedPayloadV2 {
  p: string;
  o: string;
  r: string;
  l?: CardLanguage;
  t?: CardOccasion;
  m?: string;
  d?: [number, number, number, number]; // [hand, box, icon, logoSize]
}

export interface CardStats {
  views: number;
  lastOpenedAt: string | null;
}

export interface TeamCloudPreset {
  code: string;
  customDomain?: string;
  brandKit: BrandKitPreset;
  updatedAt?: string;
}

function toBase64Url(str: string): string {
  const bytes = new TextEncoder().encode(str);
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replaceAll('+', '-').replaceAll('/', '_').replace(/=+$/, '');
}

function fromBase64Url(token: string): string {
  const normalized = token.replaceAll('-', '+').replaceAll('_', '/');
  const padded = normalized + '='.repeat((4 - (normalized.length % 4)) % 4);
  const binary = atob(padded);
  const bytes = Uint8Array.from(binary, (c) => c.charCodeAt(0));
  return new TextDecoder().decode(bytes);
}

function sanitizeOccasion(raw: unknown): CardOccasion {
  if (typeof raw === 'string' && (OCCASION_LIST as readonly string[]).includes(raw)) {
    return raw as CardOccasion;
  }
  return 'newyear2027';
}

function sanitizeDesign(raw: Partial<CardDesign> | undefined): CardDesign {
  const hand =
    typeof raw?.hand === 'number' && Number.isInteger(raw.hand) && raw.hand >= 0 && raw.hand <= 5
      ? raw.hand
      : 0;
  const box =
    typeof raw?.box === 'number' && Number.isInteger(raw.box) && raw.box >= 0 && raw.box <= 7
      ? raw.box
      : 0;
  const icon =
    typeof raw?.icon === 'number' && Number.isInteger(raw.icon) && raw.icon >= 0 && raw.icon <= 10
      ? raw.icon
      : 0;
  const logoSize =
    typeof raw?.logoSize === 'number' &&
    Number.isInteger(raw.logoSize) &&
    raw.logoSize >= 50 &&
    raw.logoSize <= 200
      ? raw.logoSize
      : 100;
  const logo =
    typeof raw?.logo === 'string' &&
    raw.logo.length <= 125_000 &&
    /^data:image\/png;base64,iVBORw0KGgo[A-Za-z0-9+/=]+$/.test(raw.logo)
      ? raw.logo
      : '';
  return { hand, box, icon, logo, logoSize };
}

function resolveBaseOrigin(customDomain?: string): string {
  const trimmed = (customDomain || '').trim().replace(/\/+$/, '');
  if (trimmed && /^https?:\/\/.+/i.test(trimmed)) {
    return trimmed;
  }
  return window.location.origin;
}

export function encodeGiftHashLink(data: CardData, customDomain?: string): string {
  const { hand, box, icon, logoSize } = data.design;
  const hasDesign = hand !== 0 || box !== 0 || icon !== 0 || logoSize !== 100;
  const customMessage = data.greetingMode === 'custom' ? data.customMessage.trim() : '';

  const payload: EncodedPayloadV2 = {
    p: data.person.trim(),
    o: data.org.trim(),
    r: data.rep.trim(),
    ...(data.lang !== 'th' ? { l: data.lang } : {}),
    ...(data.occasion !== 'newyear2027' ? { t: data.occasion } : {}),
    ...(customMessage ? { m: customMessage } : {}),
    ...(hasDesign ? { d: [hand, box, icon, logoSize] } : {}),
  };

  const base = resolveBaseOrigin(customDomain);
  return `${base}/?openExternalBrowser=1#gift=${toBase64Url(JSON.stringify(payload))}`;
}

function sanitizeVoiceAudio(raw: unknown): string {
  if (
    typeof raw === 'string' &&
    raw.length > 0 &&
    raw.length <= 1_100_000 &&
    /^data:audio\/[a-z0-9.+-]+(?:;[a-z0-9=.-]+)*;base64,[A-Za-z0-9+/=]+$/i.test(raw)
  ) {
    return raw;
  }
  return '';
}

function sanitizeVoiceDuration(raw: unknown): number | undefined {
  if (typeof raw === 'number' && Number.isFinite(raw) && raw > 0 && raw <= 60) {
    return Math.round(raw);
  }
  return undefined;
}

export async function createShareLink(
  data: CardData,
  customDomain?: string,
): Promise<{ url: string; shortId?: string; isShort: boolean }> {
  const cleanVoice = sanitizeVoiceAudio(data.voiceAudio);
  const cleanPayload = {
    person: data.person.trim(),
    org: data.org.trim(),
    rep: data.rep.trim(),
    lang: data.lang,
    occasion: data.occasion,
    greetingMode: data.greetingMode,
    customMessage: data.greetingMode === 'custom' ? data.customMessage.trim() : '',
    ...(cleanVoice ? { voiceAudio: cleanVoice, voiceDuration: sanitizeVoiceDuration(data.voiceDuration) } : {}),
    design: data.design,
  };

  try {
    const res = await fetch('/api/gift', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(cleanPayload),
    });
    if (res.ok) {
      const json = (await res.json()) as { id?: string };
      if (json.id && /^[a-zA-Z0-9_-]{10,24}$/.test(json.id)) {
        const base = resolveBaseOrigin(customDomain);
        return {
          url: `${base}/?g=${json.id}&openExternalBrowser=1`,
          shortId: json.id,
          isShort: true,
        };
      }
    }
  } catch {
    // Fallback to client-side hash link when running locally without Netlify Functions
  }

  return {
    url: encodeGiftHashLink(data, customDomain),
    isShort: false,
  };
}

export async function fetchShortCard(id: string): Promise<CardData | null> {
  try {
    const res = await fetch(`/api/gift?id=${encodeURIComponent(id)}`);
    if (!res.ok) return null;
    const raw = (await res.json()) as Partial<CardData>;
    if (
      typeof raw.person !== 'string' ||
      typeof raw.org !== 'string' ||
      typeof raw.rep !== 'string' ||
      !raw.person.trim() ||
      !raw.org.trim() ||
      !raw.rep.trim()
    ) {
      return null;
    }

    const lang: CardLanguage = raw.lang === 'en' ? 'en' : 'th';
    const customMessage =
      typeof raw.customMessage === 'string' && raw.customMessage.length <= FIELD_LIMITS.customMessage
        ? raw.customMessage.trim()
        : '';
    const voiceAudio = sanitizeVoiceAudio(raw.voiceAudio);
    const voiceDuration = voiceAudio ? sanitizeVoiceDuration(raw.voiceDuration) : undefined;

    return {
      person: raw.person.trim().slice(0, FIELD_LIMITS.person),
      org: raw.org.trim().slice(0, FIELD_LIMITS.org),
      rep: raw.rep.trim().slice(0, FIELD_LIMITS.rep),
      lang,
      occasion: sanitizeOccasion(raw.occasion),
      greetingMode: customMessage ? 'custom' : 'standard',
      customMessage,
      ...(voiceAudio ? { voiceAudio, voiceDuration } : {}),
      design: sanitizeDesign(raw.design),
    };
  } catch {
    return null;
  }
}

export async function fetchCardStats(ids: string[]): Promise<Record<string, CardStats>> {
  const unique = Array.from(new Set(ids.filter(Boolean))).slice(0, 100);
  if (unique.length === 0) return {};
  try {
    const res = await fetch(`/api/gift?stats=${encodeURIComponent(unique.join(','))}`);
    if (!res.ok) return {};
    const json = (await res.json()) as { stats?: Record<string, CardStats> };
    return json.stats ?? {};
  } catch {
    return {};
  }
}

export async function fetchTeamPreset(code: string): Promise<TeamCloudPreset | null> {
  try {
    const res = await fetch(`/api/team?code=${encodeURIComponent(code.trim().toUpperCase())}`);
    if (!res.ok) return null;
    return (await res.json()) as TeamCloudPreset;
  } catch {
    return null;
  }
}

export async function saveTeamPreset(payload: TeamCloudPreset): Promise<boolean> {
  try {
    const res = await fetch('/api/team', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    return res.ok;
  } catch {
    return false;
  }
}

export function decodeGiftHash(hash: string): CardData | null {
  if (!hash.startsWith('#gift=')) return null;
  try {
    const raw = JSON.parse(fromBase64Url(hash.slice(6))) as unknown;

    if (Array.isArray(raw) && raw.length >= 3) {
      const [p, o, r] = raw;
      if (
        typeof p === 'string' &&
        typeof o === 'string' &&
        typeof r === 'string' &&
        p.trim() &&
        o.trim() &&
        r.trim() &&
        p.length <= FIELD_LIMITS.person &&
        o.length <= FIELD_LIMITS.org &&
        r.length <= FIELD_LIMITS.rep
      ) {
        const lang: CardLanguage = raw[3] === 'en' ? 'en' : 'th';
        const customMessage =
          typeof raw[4] === 'string' ? raw[4].trim().slice(0, FIELD_LIMITS.customMessage) : '';
        return {
          person: p.trim(),
          org: o.trim(),
          rep: r.trim(),
          lang,
          occasion: 'newyear2027',
          greetingMode: customMessage ? 'custom' : 'standard',
          customMessage,
          design: { ...DEFAULT_DESIGN },
        };
      }
      return null;
    }

    if (raw && typeof raw === 'object') {
      const obj = raw as Partial<EncodedPayloadV2>;
      if (
        typeof obj.p === 'string' &&
        typeof obj.o === 'string' &&
        typeof obj.r === 'string' &&
        obj.p.trim() &&
        obj.o.trim() &&
        obj.r.trim() &&
        obj.p.length <= FIELD_LIMITS.person &&
        obj.o.length <= FIELD_LIMITS.org &&
        obj.r.length <= FIELD_LIMITS.rep
      ) {
        const lang: CardLanguage = obj.l === 'en' ? 'en' : 'th';
        const customMessage =
          typeof obj.m === 'string' && obj.m.length <= FIELD_LIMITS.customMessage ? obj.m.trim() : '';
        const d = Array.isArray(obj.d) ? obj.d : undefined;
        return {
          person: obj.p.trim(),
          org: obj.o.trim(),
          rep: obj.r.trim(),
          lang,
          occasion: sanitizeOccasion(obj.t),
          greetingMode: customMessage ? 'custom' : 'standard',
          customMessage,
          design: sanitizeDesign(
            d ? { hand: d[0], box: d[1], icon: d[2], logoSize: d[3] } : undefined,
          ),
        };
      }
    }

    return null;
  } catch {
    return null;
  }
}

export function shareViaLine(
  url: string,
  lang: CardLanguage,
  occasion: CardOccasion,
): 'mobile' | 'desktop' {
  const theme = OCCASION_THEMES[occasion];
  const prefix = lang === 'en' ? theme.sharePrefixEn : theme.sharePrefixTh;
  const message = prefix + url;
  const isMobile =
    /Android|iPhone|iPad|iPod/i.test(navigator.userAgent) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);

  if (isMobile) {
    window.location.href = `https://line.me/R/share?text=${encodeURIComponent(message)}`;
    return 'mobile';
  }

  window.open(
    `https://social-plugins.line.me/lineit/share?url=${encodeURIComponent(url)}`,
    '_blank',
    'noopener,noreferrer',
  );
  return 'desktop';
}
