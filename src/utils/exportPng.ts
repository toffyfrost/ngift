import { COPY, DEMO_DATA, MASCOT_ICONS, OCCASION_THEMES, type CardData } from '../types/card';

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error(`Failed to load image: ${src}`));
    img.src = src;
  });
}

type SegmenterLike = new (
  locale: string,
  options?: { granularity?: string },
) => { segment: (input: string) => Iterable<{ segment: string }> };

function segmentText(value: string, granularity: 'grapheme' | 'word'): string[] {
  const SegmenterCtor = (Intl as unknown as { Segmenter?: SegmenterLike }).Segmenter;
  if (typeof SegmenterCtor === 'function') {
    return Array.from(new SegmenterCtor('th', { granularity }).segment(value), (x) => x.segment);
  }
  return Array.from(value);
}

function wrapCoverLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  size: number,
  weight: number,
  maxWidth: number,
): string[] {
  ctx.font = `${weight} ${size}px "IBM Plex Sans Thai", sans-serif`;
  const rows: string[] = [''];
  for (const part of segmentText(text, 'grapheme')) {
    const current = rows[rows.length - 1];
    if (ctx.measureText(current + part).width > maxWidth && current.length > 0) {
      rows.push(part.trimStart());
    } else {
      rows[rows.length - 1] += part;
    }
  }
  return rows;
}

function downloadBlob(blob: Blob, filename: string): void {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = filename;
  document.body.append(a);
  a.click();
  a.remove();
  window.setTimeout(() => URL.revokeObjectURL(a.href), 60_000);
}

export async function exportCardCoverPng(
  data: CardData,
  artUrl: string,
  options?: { previewOnly?: boolean },
): Promise<string> {
  const theme = OCCASION_THEMES[data.occasion];
  const demo = DEMO_DATA[data.lang];
  const recipient = data.person.trim() || demo.person;
  const company = data.org.trim();
  const logoSrc = data.design.logo || '/ngift-logo.svg';
  const logoScale = (data.design.logoSize || 100) / 100;
  const footerText =
    theme.heroDisplay === '2027' ? `${theme.scriptEnd} 2027` : theme.scriptEnd;

  const [gift, logo] = await Promise.all([
    loadImage(artUrl),
    loadImage(logoSrc),
    document.fonts.load('48px "Pinyon Script"', theme.scriptFront),
    document.fonts.load('500 24px "IBM Plex Sans Thai"', recipient),
    document.fonts.load('400 16px "IBM Plex Sans Thai"', company),
  ]);

  const output = document.createElement('canvas');
  output.width = 1080;
  output.height = 1800;
  const g = output.getContext('2d');
  if (!g) throw new Error('Canvas 2D context unavailable');

  g.scale(2.5, 2.5);
  g.fillStyle = theme.cardBg;
  g.fillRect(0, 0, 432, 720);

  if (theme.artworkUrl) {
    const coverScale = Math.max(432 / gift.naturalWidth, 720 / gift.naturalHeight);
    const drawW = gift.naturalWidth * coverScale;
    const drawH = gift.naturalHeight * coverScale;
    g.drawImage(gift, (432 - drawW) / 2, (720 - drawH) / 2, drawW, drawH);

    const shade = g.createLinearGradient(0, 0, 0, 720);
    shade.addColorStop(0, `${theme.cardBg}cc`);
    shade.addColorStop(0.24, `${theme.cardBg}55`);
    shade.addColorStop(0.38, `${theme.cardBg}00`);
    shade.addColorStop(0.76, `${theme.cardBg}00`);
    shade.addColorStop(1, `${theme.cardBg}d8`);
    g.fillStyle = shade;
    g.fillRect(0, 0, 432, 720);
  } else {
    const artHeight = (432 * gift.naturalHeight) / gift.naturalWidth;
    g.drawImage(gift, 0, 108 + Math.max(0, logoScale - 1) * 35, 432, artHeight);

    const shade = g.createLinearGradient(0, 0, 0, 720);
    shade.addColorStop(0, theme.cardBg);
    shade.addColorStop(0.17, theme.cardBg);
    shade.addColorStop(0.36, `${theme.cardBg}00`);
    shade.addColorStop(0.77, `${theme.cardBg}00`);
    shade.addColorStop(0.98, theme.cardBg);
    g.fillStyle = shade;
    g.fillRect(0, 0, 432, 720);
  }

  for (let i = 0; i < 85; i++) {
    const sx = (i * 137.52) % 432;
    const sy = (i * i * 17.17) % 720;
    const r = 0.6 + (i % 3) * 0.5;
    g.fillStyle = `rgba(255, 218, 145, ${0.25 + (i % 5) * 0.1})`;
    g.beginPath();
    g.arc(sx, sy, r, 0, Math.PI * 2);
    g.fill();
  }

  g.strokeStyle = theme.frameColor;
  g.lineWidth = 1;
  g.beginPath();
  g.roundRect(14, 14, 404, 692, 15);
  g.stroke();

  const lw = 158 * logoScale;
  const lh = (lw * logo.naturalHeight) / logo.naturalWidth;
  const shift = Math.max(0, lh - 56);
  g.drawImage(logo, 216 - lw / 2, 30 - shift * 0.17, lw, lh);

  g.textAlign = 'center';
  g.fillStyle = '#ffe1ac';
  g.font = '49px "Pinyon Script", Georgia, cursive';
  g.fillText(theme.scriptFront, 216, 130 + shift * 0.83, 360);

  let size = 24;
  let nameLines: string[] = [];
  let companyLines: string[] = [];
  do {
    nameLines = wrapCoverLines(g, recipient, size, 500, 360);
    companyLines = company ? wrapCoverLines(g, company, Math.max(13, size - 7), 400, 360) : [];
    if (nameLines.length * (size + 7) + companyLines.length * Math.max(19, size) <= 112) break;
    size--;
  } while (size >= 13);

  const lineHeight = Math.max(19, size);
  let y = 192 + shift * 0.83 - (nameLines.length * (size + 7) + companyLines.length * lineHeight) / 2;

  g.fillStyle = '#fff5df';
  g.font = `500 ${size}px "IBM Plex Sans Thai", sans-serif`;
  for (const line of nameLines) {
    y += size + 7;
    g.fillText(line, 216, y, 360);
  }

  if (companyLines.length > 0) {
    g.fillStyle = '#d5deeb';
    g.font = `400 ${Math.max(13, size - 7)}px "IBM Plex Sans Thai", sans-serif`;
    for (const line of companyLines) {
      y += lineHeight;
      g.fillText(line, 216, y, 360);
    }
  }

  g.font = '38px "Pinyon Script", Georgia, cursive';
  g.fillStyle = '#ffe1ac';
  g.fillText(footerText, 216, 668, 350);

  const dataUrl = output.toDataURL('image/png');
  if (!options?.previewOnly) {
    const blob = await new Promise<Blob | null>((resolve) => output.toBlob(resolve, 'image/png'));
    if (!blob) throw new Error('Failed to render PNG blob');
    const safeName = recipient.replace(/[^\p{L}\p{M}\p{N} -]/gu, '').trim() || 'card';
    downloadBlob(blob, `ngift-${data.occasion}-${safeName}.png`);
  }
  return dataUrl;
}

export async function exportGreetingWishPng(
  data: CardData,
  artUrl: string,
  options?: { previewOnly?: boolean },
): Promise<string> {
  const theme = OCCASION_THEMES[data.occasion];
  const copy = COPY[data.lang];
  const demo = DEMO_DATA[data.lang];
  const name = data.person.trim() || demo.person;
  const org = data.org.trim();
  const rep = data.rep.trim() || demo.rep;
  const defaultGreeting =
    data.lang === 'en' ? theme.defaultGreetingEn : theme.defaultGreetingTh;
  const text =
    data.greetingMode === 'custom' && data.customMessage.trim()
      ? data.customMessage.trim()
      : defaultGreeting;
  const closing = copy.signOff;
  const logoSrc = data.design.logo || '/ngift-logo.svg';
  const logoScale = (data.design.logoSize || 100) / 100;
  const mascot = MASCOT_ICONS[data.design.icon] || '';

  const [gift, logo] = await Promise.all([
    loadImage(artUrl),
    loadImage(logoSrc),
    document.fonts.load('48px "Pinyon Script"', theme.scriptEnd),
    document.fonts.load('500 96px "Cormorant Garamond"', '2027'),
    document.fonts.load('400 18px "IBM Plex Sans Thai"', org + text + closing),
    document.fonts.load('500 22px "IBM Plex Sans Thai"', name + rep),
  ]);

  const out = document.createElement('canvas');
  const g = out.getContext('2d');
  if (!g) throw new Error('Canvas 2D context unavailable');

  interface RowItem {
    line: string;
    font: string;
    color: string;
    step: number;
    gap: number;
  }
  const rows: RowItem[] = [];

  const addBlock = (
    value: string,
    size: number,
    weight: number,
    color: string,
    step: number,
    initialGap: number,
  ) => {
    const font = `${weight} ${size}px "IBM Plex Sans Thai", sans-serif`;
    g.font = font;
    let gap = initialGap;

    for (const paragraph of value.split('\n')) {
      let line = '';
      const push = () => {
        rows.push({ line, font, color, step, gap });
        gap = 0;
        line = '';
      };

      for (const word of segmentText(paragraph, 'word')) {
        if (line && g.measureText(line + word).width > 354) {
          push();
          if (!word.trim()) continue;
        }
        if (g.measureText(word).width <= 354) {
          line += word;
        } else {
          for (const ch of segmentText(word, 'grapheme')) {
            if (line && g.measureText(line + ch).width > 354) push();
            line += ch;
          }
        }
      }
      push();
    }
  };

  addBlock(name, 23, 500, '#fff3da', 34, 0);
  if (org) addBlock(org, 16, 400, '#d5dfeb', 24, 3);
  addBlock(text, 18, 400, '#fff7eb', 30, 24);
  addBlock(closing, 15, 400, '#c4d1e0', 23, 23);
  addBlock(rep, 22, 500, '#ffd08c', 32, 4);

  const lw = 142 * logoScale;
  const lh = (lw * logo.naturalHeight) / logo.naturalWidth;
  const pad = Math.max(0, lh - 48);
  const extra = mascot ? 58 : 0;
  const contentHeight = rows.reduce((sum, r) => sum + r.step + r.gap, 0);
  const h = Math.max(720, 334 + extra + contentHeight) + pad;
  const scale = Math.min(2.5, Math.floor((8000 / h) * 100) / 100);

  out.width = Math.round(432 * scale);
  out.height = Math.round(h * scale);
  g.scale(scale, scale);

  g.fillStyle = theme.cardBg;
  g.fillRect(0, 0, 432, h);

  if (theme.artworkUrl) {
    const coverScale = Math.max(432 / gift.naturalWidth, h / gift.naturalHeight);
    const drawW = gift.naturalWidth * coverScale;
    const drawH = gift.naturalHeight * coverScale;
    g.globalAlpha = 0.24;
    g.drawImage(gift, (432 - drawW) / 2, (h - drawH) / 2, drawW, drawH);
    g.globalAlpha = 1;
  } else {
    const artH = (530 * gift.naturalHeight) / gift.naturalWidth;
    g.globalAlpha = 0.14;
    g.drawImage(gift, -49, (h - artH) / 2, 530, artH);
    g.globalAlpha = 1;
  }

  const shade = g.createLinearGradient(0, 0, 0, h);
  shade.addColorStop(0, theme.cardBg);
  shade.addColorStop(0.5, `${theme.cardBg}55`);
  shade.addColorStop(1, theme.cardBg);
  g.fillStyle = shade;
  g.fillRect(0, 0, 432, h);

  for (let n = 1; n < 150; n++) {
    const x = (n * 137.52) % 432;
    g.fillStyle = x < 36 || x > 396 ? '#f3be7388' : '#f3be7333';
    g.beginPath();
    g.arc(x, (n * n * 17.17) % h, 0.35 + (n % 4) * 0.22, 0, Math.PI * 2);
    g.fill();
  }

  g.strokeStyle = theme.frameColor;
  g.lineWidth = 1;
  g.beginPath();
  g.roundRect(14, 14, 404, h - 28, 15);
  g.stroke();

  g.textAlign = 'center';
  g.fillStyle = '#ffe1ac';
  g.font = '48px "Pinyon Script", Georgia, cursive';
  g.fillText(theme.scriptEnd, 216, 89, 345);

  const gold = g.createLinearGradient(0, 110, 0, 188);
  gold.addColorStop(0, '#c79249');
  gold.addColorStop(0.5, '#fff4c9');
  gold.addColorStop(1, '#e0a34e');
  g.fillStyle = gold;
  if (theme.heroDisplay === '2027') {
    g.font = '500 94px "Cormorant Garamond", Georgia, serif';
    g.fillText(theme.heroDisplay, 216, 169);
  } else {
    g.font = '54px "Segoe UI Emoji", "Apple Color Emoji", serif';
    g.fillText(theme.heroDisplay, 216, 156);
  }

  g.fillStyle = '#ecc386';
  g.font = '15px serif';
  g.fillText('✦', 216, 210);
  g.fillRect(129, 204, 70, 0.6);
  g.fillRect(233, 204, 70, 0.6);

  if (mascot) {
    g.font = '44px "Segoe UI Emoji", "Apple Color Emoji", sans-serif';
    g.fillText(mascot, 216, 265);
  }

  let y = 232 + extra + (h - pad - 334 - extra - contentHeight) / 2;
  for (const r of rows) {
    y += r.gap;
    g.font = r.font;
    g.fillStyle = r.color;
    g.fillText(r.line, 216, y + r.step * 0.7, 356);
    y += r.step;
  }

  g.drawImage(logo, 216 - lw / 2, h - 30 - lh, lw, lh);

  const dataUrl = out.toDataURL('image/png');
  if (!options?.previewOnly) {
    const blob = await new Promise<Blob | null>((resolve) => out.toBlob(resolve, 'image/png'));
    if (!blob) throw new Error('Failed to render PNG blob');
    const safeName = name.replace(/[^\p{L}\p{M}\p{N} -]/gu, '').trim() || 'wishes';
    downloadBlob(blob, `ngift-${data.occasion}-${data.lang}-${safeName}.png`);
  }
  return dataUrl;
}
