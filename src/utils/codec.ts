import { COPY, FIELD_LIMITS, type CardData, type CardLanguage } from '../types/card';

interface EncodedPayloadV2 {
  p: string;
  o: string;
  r: string;
  l?: CardLanguage;
  m?: string;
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

export function encodeGiftLink(data: CardData): string {
  const payload: EncodedPayloadV2 = {
    p: data.person.trim(),
    o: data.org.trim(),
    r: data.rep.trim(),
    ...(data.lang !== 'th' ? { l: data.lang } : {}),
    ...(data.customMessage.trim() ? { m: data.customMessage.trim() } : {}),
  };
  const base = window.location.href.split('#')[0];
  return `${base}#gift=${toBase64Url(JSON.stringify(payload))}`;
}

export function decodeGiftHash(hash: string): CardData | null {
  if (!hash.startsWith('#gift=')) return null;
  try {
    const raw = JSON.parse(fromBase64Url(hash.slice(6))) as unknown;

    // Backward-compatible v1 array format: [person, org, rep]
    if (Array.isArray(raw) && raw.length === 3) {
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
        return { person: p.trim(), org: o.trim(), rep: r.trim(), lang: 'th', customMessage: '' };
      }
      return null;
    }

    // v2 object format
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
        return {
          person: obj.p.trim(),
          org: obj.o.trim(),
          rep: obj.r.trim(),
          lang,
          customMessage,
        };
      }
    }

    return null;
  } catch {
    return null;
  }
}

export function shareViaLine(url: string, lang: CardLanguage): 'mobile' | 'desktop' {
  const message = COPY[lang].lineSharePrefix + url;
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
