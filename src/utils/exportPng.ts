function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error(`Failed to load image: ${src}`));
    img.src = src;
  });
}

function wrapLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  size: number,
  weight: number,
  maxWidth: number,
): string[] {
  ctx.font = `${weight} ${size}px "IBM Plex Sans Thai", sans-serif`;
  const rows: string[] = [''];
  const SegmenterCtor = (
    Intl as unknown as {
      Segmenter?: new (
        locale: string,
        options?: { granularity: string },
      ) => { segment: (input: string) => Iterable<{ segment: string }> };
    }
  ).Segmenter;

  const segments =
    typeof SegmenterCtor === 'function'
      ? Array.from(new SegmenterCtor('th').segment(text), (part) => part.segment)
      : Array.from(text);

  for (const part of segments) {
    const current = rows[rows.length - 1];
    if (ctx.measureText(current + part).width > maxWidth && current.length > 0) {
      rows.push(part.trimStart());
    } else {
      rows[rows.length - 1] += part;
    }
  }
  return rows;
}

export async function exportCardPng(recipient: string, company: string): Promise<void> {
  const [gift, logo] = await Promise.all([
    loadImage('/gift.webp'),
    loadImage('/ngift-logo.svg'),
    document.fonts.load('48px "Pinyon Script"', 'A gift for you'),
    document.fonts.load('500 24px "IBM Plex Sans Thai"', recipient),
    document.fonts.load('400 16px "IBM Plex Sans Thai"', company),
  ]);

  const output = document.createElement('canvas');
  output.width = 1080;
  output.height = 1800;
  const g = output.getContext('2d');
  if (!g) throw new Error('Canvas 2D context unavailable');

  g.scale(2.5, 2.5);
  g.fillStyle = '#040b17';
  g.fillRect(0, 0, 432, 720);

  // Gift art
  const artHeight = (432 * gift.height) / gift.width;
  g.drawImage(gift, 0, 108, 432, artHeight);

  // Top & bottom vignette shade
  const shade = g.createLinearGradient(0, 0, 0, 720);
  shade.addColorStop(0, '#030a17');
  shade.addColorStop(0.17, '#030a17');
  shade.addColorStop(0.36, '#030a1700');
  shade.addColorStop(0.77, '#030a1700');
  shade.addColorStop(0.98, '#030a17');
  g.fillStyle = shade;
  g.fillRect(0, 0, 432, 720);

  // Subtle ambient stardust
  for (let i = 0; i < 85; i++) {
    const x = (Math.sin(i * 12.9898) * 43758.5453) % 1;
    const y = (Math.sin(i * 78.233) * 24634.6345) % 1;
    const sx = Math.abs(x) * 432;
    const sy = Math.abs(y) * 720;
    const r = 0.6 + (i % 3) * 0.55;
    g.fillStyle = `rgba(255, 218, 145, ${0.25 + (i % 5) * 0.1})`;
    g.beginPath();
    g.arc(sx, sy, r, 0, Math.PI * 2);
    g.fill();
  }

  // Gold hairline frame
  g.strokeStyle = 'rgba(211, 172, 108, 0.42)';
  g.lineWidth = 1;
  g.beginPath();
  g.roundRect(14, 14, 404, 692, 15);
  g.stroke();

  // ngift logo centered at top
  const logoWidth = 152;
  const logoHeight = (logoWidth * logo.height) / logo.width;
  g.drawImage(logo, (432 - logoWidth) / 2, 34, logoWidth, logoHeight);

  // Occasion script
  g.textAlign = 'center';
  g.fillStyle = '#ffe1ac';
  g.font = '48px "Pinyon Script", Georgia, cursive';
  g.fillText('A gift for you', 216, 128);

  // Adaptive recipient & company typography
  let size = 24;
  let nameLines: string[] = [];
  let companyLines: string[] = [];
  do {
    nameLines = wrapLines(g, recipient, size, 500, 360);
    companyLines = wrapLines(g, company, Math.max(13, size - 7), 400, 360);
    if (nameLines.length * (size + 7) + companyLines.length * Math.max(19, size) <= 112) break;
    size--;
  } while (size >= 13);

  const lineHeight = Math.max(19, size);
  let y = 192 - (nameLines.length * (size + 7) + companyLines.length * lineHeight) / 2;

  g.fillStyle = '#fff5df';
  g.font = `500 ${size}px "IBM Plex Sans Thai", sans-serif`;
  for (const line of nameLines) {
    y += size + 7;
    g.fillText(line, 216, y, 360);
  }

  g.fillStyle = '#d5deeb';
  g.font = `400 ${Math.max(13, size - 7)}px "IBM Plex Sans Thai", sans-serif`;
  for (const line of companyLines) {
    y += lineHeight;
    g.fillText(line, 216, y, 360);
  }

  // Footer
  g.font = '38px "Pinyon Script", Georgia, cursive';
  g.fillStyle = '#ffe1ac';
  g.fillText('Happy New Year 2027', 216, 668, 350);

  const blob = await new Promise<Blob | null>((resolve) => output.toBlob(resolve, 'image/png'));
  if (!blob) throw new Error('Failed to render PNG blob');

  const safeName = recipient.replace(/[^\p{L}\p{M}\p{N} -]/gu, '').trim() || 'card';
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `ngift-2027-${safeName}.png`;
  document.body.append(a);
  a.click();
  a.remove();
  window.setTimeout(() => URL.revokeObjectURL(a.href), 60_000);
}
