import { getStore } from '@netlify/blobs';
import type { Context } from '@netlify/edge-functions';

const ID_PATTERN = /^[a-zA-Z0-9_-]{10,24}$/;

interface StoredCardMeta {
  person?: string;
  org?: string;
  rep?: string;
  lang?: 'th' | 'en';
  occasion?: 'newyear2027' | 'cny' | 'thankyou' | 'birthday';
}

function escapeHtmlAttr(input: string): string {
  return input
    .replaceAll('&', '&amp;')
    .replaceAll('"', '&quot;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;');
}

function buildMeta(card: StoredCardMeta): { title: string; description: string } {
  const person = (card.person || '').trim();
  const org = (card.org || '').trim();
  const rep = (card.rep || '').trim();
  const isEn = card.lang === 'en';

  const occasionLabel = (() => {
    switch (card.occasion) {
      case 'cny':
        return isEn ? 'Chinese New Year Gift' : 'ของขวัญตรุษจีน';
      case 'thankyou':
        return isEn ? 'A Thank You Gift' : 'การ์ดขอบคุณสุดพิเศษ';
      case 'birthday':
        return isEn ? 'Happy Birthday Gift' : 'ของขวัญวันเกิดสุดพิเศษ';
      default:
        return isEn ? 'New Year 2027 Gift' : 'ของขวัญปีใหม่ 2027';
    }
  })();

  const title = person
    ? isEn
      ? `${occasionLabel} for ${person} • ngift`
      : `${occasionLabel} สำหรับ${person} • ngift`
    : `${occasionLabel} • ngift`;

  const description = rep
    ? isEn
      ? `Sent with appreciation by ${rep}${org ? ` · ${org}` : ''}`
      : `ส่งถึงคุณจาก ${rep}${org ? ` · ${org}` : ''}`
    : isEn
      ? 'Tap to open your personalized interactive gift card.'
      : 'แตะเพื่อเปิดการ์ดอวยพรสุดพิเศษที่ส่งถึงคุณ';

  return { title, description };
}

export default async (request: Request, context: Context): Promise<Response> => {
  const url = new URL(request.url);
  const id = url.searchParams.get('g');

  const response = await context.next();
  if (!id || !ID_PATTERN.test(id)) {
    return response;
  }

  const contentType = response.headers.get('content-type') || '';
  if (!contentType.includes('text/html')) {
    return response;
  }

  try {
    const store = getStore('ngift-cards');
    const raw = await store.get(id, { type: 'text' });
    if (!raw) return response;

    const card = JSON.parse(raw) as StoredCardMeta;
    const { title, description } = buildMeta(card);
    const safeTitle = escapeHtmlAttr(title);
    const safeDesc = escapeHtmlAttr(description);

    let html = await response.text();
    html = html
      .replace(/<title>[^<]*<\/title>/i, `<title>${safeTitle}</title>`)
      .replace(
        /<meta property="og:title" content="[^"]*"\s*\/?>/i,
        `<meta property="og:title" content="${safeTitle}" />`,
      )
      .replace(
        /<meta property="og:description" content="[^"]*"\s*\/?>/i,
        `<meta property="og:description" content="${safeDesc}" />`,
      );

    const headers = new Headers(response.headers);
    headers.delete('content-length');
    return new Response(html, { status: response.status, headers });
  } catch {
    return response;
  }
};
