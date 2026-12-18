const artCache = new Map<string, string>();

const BOX_PALETTES: readonly [number, number, number][] = [
  [1, 1, 1],
  [2.55, 0.28, 0.52],
  [0.23, 1.78, 1.47],
  [2.52, 2.45, 2.25],
  [1.62, 0.68, 2.36],
  [0.4, 1.7, 2.85],
  [2.6, 1.28, 1.53],
  [0.45, 0.48, 0.6],
];

const GLOVE_THREADS: readonly [number, number, number][] = [
  [1, 1, 1],
  [2.6, 2.55, 2.39],
  [0.16, 2.1, 1.69],
  [2.95, 2.27, 0.46],
  [1.8, 2, 2.12],
];

export async function renderDesignArt(hand: number, box: number): Promise<string> {
  const source = hand === 5 ? '/bare.png' : '/gift.webp';
  if ((hand === 5 || hand === 0) && box === 0) return source;

  const key = `${hand}:${box}`;
  const cached = artCache.get(key);
  if (cached) return cached;

  const im = new Image();
  im.src = source;
  await im.decode();

  const c = document.createElement('canvas');
  c.width = im.naturalWidth;
  c.height = im.naturalHeight;
  const g = c.getContext('2d', { willReadFrequently: true });
  if (!g) return source;

  const w = c.width;
  const h = c.height;
  g.drawImage(im, 0, 0);

  const frame = g.getImageData(0, 0, w, h);
  const d = frame.data;

  const glovePath = new Path2D(
    'M8 627 Q10 618 20 615 L56 578 Q55 560 60 552 L49 514 L56 487 L59 464 L70 444 Q78 411 91 419 Q97 421 96 450 L95 476 L98 499 Q132 506 151 546 Q207 537 239 536 L247 548 Q200 606 171 616 L146 624 L85 692 Q78 638 8 627Z M248 548 L255 537 Q273 536 299 551 L330 553 Q343 511 384 499 L401 447 Q410 417 424 424 Q431 427 430 449 L433 472 Q427 490 429 519 L419 557 L422 580 L466 621 Q476 624 477 633 Q408 634 392 697 L334 632 Q290 622 248 548Z',
  );
  const bodyPath = new Path2D(
    'M87 323 L190 300 L414 312 L413 362 L407 364 L404 439 L384 499 L294 541 L98 499 L94 419 L94 373 L87 373Z',
  );
  const ribbonPath = new Path2D(
    'M162 520 L164 341 Q164 322 174 322 L235 302 L255 310 L214 332 L207 529Z M339 519 L346 337 L344 328 L313 319 L346 312 L372 322 L373 354 L366 505Z',
  );

  const palette = BOX_PALETTES[box] ?? BOX_PALETTES[0];
  const thread = GLOVE_THREADS[hand] ?? GLOVE_THREADS[0];

  const mask = document.createElement('canvas');
  mask.width = w;
  mask.height = h;
  const m = mask.getContext('2d', { willReadFrequently: true });
  if (!m) return source;
  m.scale(w / 506, h / 720);

  const makeLayer = (path: Path2D) => {
    m.clearRect(0, 0, 506, 720);
    m.fill(path);
    return m.getImageData(0, 0, w, h).data;
  };

  const gloves = makeLayer(glovePath);
  const boxes = makeLayer(bodyPath);
  const bands = makeLayer(ribbonPath);

  if (hand === 2) {
    g.filter = 'blur(3px)';
    g.drawImage(im, 0, 0);
    g.filter = 'none';
  }
  const smooth = hand === 2 ? g.getImageData(0, 0, w, h).data : d;

  for (let i = 0; i < d.length; i += 4) {
    const x = (((i / 4) % w) * 506) / w;
    const y = (Math.floor(i / 4 / w) * 720) / h;
    if (y < 210 || y > 699) continue;

    const r = d[i];
    const green = d[i + 1];
    const b = d[i + 2];
    const v = (r + green * 2 + b) / 4;
    const warm = r > b * 1.12 && r > green * 1.04;

    if (
      hand === 5 &&
      y > 414 &&
      ((x < 98 && warm) || (x > 390 && warm) || y > 543 || (y > 497 && (x < 115 || x > 375)))
    ) {
      continue;
    } else if (hand && hand !== 5 && gloves[i + 3]) {
      const distance = x < 245 ? x : 484 - x;
      const palm = distance > 92 && y < 607 && y < distance * 0.5 + 513;
      const l = hand === 2 ? (smooth[i] + smooth[i + 1] * 2 + smooth[i + 2]) / 4 : v;
      const a = gloves[i + 3] / 255;
      let light =
        hand === 2
          ? Math.sqrt(l) * 13 + 20 * Math.pow(Math.cos((distance + y * 0.55) / 11), 10)
          : Math.pow(l, 0.74) * 5.9;
      if (hand === 4 && palm) light *= 0.27;
      if (hand === 1 && y > 614 + distance * 0.68) light *= 0.45;
      if (hand === 3) light *= 1 + 0.08 * Math.sin((x + y) * 2);
      for (let j = 0; j < 3; j++) {
        d[i + j] = d[i + j] * (1 - a) + a * (light * thread[j] + Math.max(0, l - 64) * 0.6);
      }
    } else if (box) {
      const bow =
        y < 326 &&
        x > 113 &&
        x < 389 &&
        warm &&
        v > 26 &&
        (y < 304 ||
          (x < 198 && x > 127 && y < 322) ||
          (x >= 198 && x < 256 && y < 321 - (x - 198) * 0.25) ||
          (x >= 256 && x < 322 && y < 309 + (x - 256) * 0.26) ||
          (x >= 322 && x < 371 && y < 313));

      if (bow || (bands[i + 3] && y > 320) || (bands[i + 3] && warm) || (boxes[i + 3] && warm && y > 341)) {
        if ([2, 3, 5, 6].includes(box)) {
          const tint = box === 3 ? [0.55, 0.74, 1.18] : box === 6 ? [1.19, 0.84, 0.83] : [0.94, 1, 1.1];
          for (let j = 0; j < 3; j++) {
            d[i + j] = v * tint[j] + Math.max(0, v - 175) * 0.6;
          }
        }
      } else if (boxes[i + 3]) {
        const l = Math.pow(v, 0.83) * 3.6;
        const u = (x + 20) % 36;
        const t = (((y - x * 0.09) % 36) + 36) % 36;
        const detail =
          box === 1
            ? Math.hypot(u - 18, t - 18) < 1.6
            : box === 2
              ? Math.abs(Math.abs(u - 18) + Math.abs(t - 18) - 18) < 0.6
              : box === 4
                ? (Math.abs(u - 18) < 0.8 && Math.abs(t - 18) < 5) ||
                  (Math.abs(t - 18) < 0.8 && Math.abs(u - 18) < 4)
                : box === 7
                  ? u < 0.7 || t < 0.7
                  : false;
        for (let j = 0; j < 3; j++) {
          d[i + j] = l * palette[j] + (detail ? 65 : 0);
        }
      }
    }
  }

  g.putImageData(frame, 0, 0);
  const url = c.toDataURL('image/webp', 0.94);

  if (artCache.size >= 8) {
    const oldest = artCache.keys().next().value;
    if (oldest) artCache.delete(oldest);
  }
  artCache.set(key, url);
  return url;
}

export async function processLogoFile(file: File): Promise<string> {
  if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type) || file.size > 5 * 1024 * 1024) {
    throw new Error('Invalid file type or size');
  }

  const objectUrl = URL.createObjectURL(file);
  try {
    const image = new Image();
    image.src = objectUrl;
    await image.decode();

    // Auto-trim transparent margins
    const scan = document.createElement('canvas');
    const ratio = Math.min(1, 1200 / Math.max(image.width, image.height));
    scan.width = Math.max(1, Math.round(image.width * ratio));
    scan.height = Math.max(1, Math.round(image.height * ratio));
    const ctx = scan.getContext('2d');
    if (!ctx) throw new Error('Canvas unavailable');

    ctx.drawImage(image, 0, 0, scan.width, scan.height);
    const alpha = ctx.getImageData(0, 0, scan.width, scan.height).data;
    let left = scan.width;
    let top = scan.height;
    let right = -1;
    let bottom = -1;

    for (let i = 3; i < alpha.length; i += 4) {
      if (alpha[i] > 0) {
        const n = (i - 3) / 4;
        const x = n % scan.width;
        const y = Math.floor(n / scan.width);
        if (x < left) left = x;
        if (x > right) right = x;
        if (y < top) top = y;
        if (y > bottom) bottom = y;
      }
    }
    if (right < 0) throw new Error('Empty image');

    const dx = image.width / scan.width;
    const dy = image.height / scan.height;
    const sw = (right - left + 1) * dx;
    const sh = (bottom - top + 1) * dy;

    for (const width of [480, 360, 240]) {
      const c = document.createElement('canvas');
      c.width = width;
      c.height = Math.round(width / 3);
      const g = c.getContext('2d');
      if (!g) continue;
      const scale = Math.min((width * 0.94) / sw, (c.height * 0.9) / sh);
      const dw = sw * scale;
      const dh = sh * scale;
      g.drawImage(image, left * dx, top * dy, sw, sh, (width - dw) / 2, (c.height - dh) / 2, dw, dh);
      const dataUrl = c.toDataURL('image/png');
      if (dataUrl.length <= 120_000) return dataUrl;
    }

    throw new Error('Logo too large after compression');
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}
