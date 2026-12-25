import { getStore } from '@netlify/blobs';
import type { Context } from '@netlify/edge-functions';

const ID_PATTERN = /^[a-zA-Z0-9_-]{10,24}$/;

interface StoredCardMeta {
  person?: string;
  org?: string;
  rep?: string;
  lang?: 'th' | 'en';
  occasion?: 'newyear2027' | 'christmas' | 'cny' | 'thankyou' | 'birthday';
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
      case 'christmas':
        return isEn ? 'Merry Christmas Gift' : 'การ์ดอวยพรเมอร์รี่คริสต์มาส';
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
      : 'แตะเพื่อเปิดการ์ดอวยพรและกล่องของขวัญสุดพิเศษที่ส่งถึงคุณ';

  return { title, description };
}

function replaceMetaContent(html: string, attr: 'property' | 'name', key: string, value: string): string {
  const pattern = new RegExp(`<meta\\s+${attr}="${key}"\\s+content="[^"]*"\\s*\\/?>`, 'i');
  return html.replace(pattern, `<meta ${attr}="${key}" content="${value}" />`);
}

export default async (request: Request, context: Context): Promise<Response> => {
  const response = await context.next();
  const contentType = response.headers.get('content-type') || '';
  if (!contentType.includes('text/html')) {
    return response;
  }

  const url = new URL(request.url);
  const id = url.searchParams.get('g');
  const ogUrl = escapeHtmlAttr(`${url.origin}${url.pathname}${url.search}`);
  const ogImage = escapeHtmlAttr(`${url.origin}/og-cover-v2.jpg`);

  let meta: { title: string; description: string } | null = null;
  if (id && ID_PATTERN.test(id)) {
    try {
      const store = getStore('ngift-cards');
      const raw = await store.get(id, { type: 'text' });
      if (raw) {
        const card = JSON.parse(raw) as StoredCardMeta;
        meta = buildMeta(card);
      }
    } catch {
      // Fallback to default OG title/description while still ensuring absolute og:image & og:url
    }
  }

  let html = await response.text();
  html = replaceMetaContent(html, 'property', 'og:url', ogUrl);
  html = replaceMetaContent(html, 'property', 'og:image', ogImage);
  html = replaceMetaContent(html, 'property', 'og:image:secure_url', ogImage);
  html = replaceMetaContent(html, 'name', 'twitter:image', ogImage);

  if (meta) {
    const safeTitle = escapeHtmlAttr(meta.title);
    const safeDesc = escapeHtmlAttr(meta.description);
    html = html.replace(/<title>[^<]*<\/title>/i, `<title>${safeTitle}</title>`);
    html = replaceMetaContent(html, 'name', 'description', safeDesc);
    html = replaceMetaContent(html, 'property', 'og:title', safeTitle);
    html = replaceMetaContent(html, 'property', 'og:description', safeDesc);
    html = replaceMetaContent(html, 'name', 'twitter:title', safeTitle);
    html = replaceMetaContent(html, 'name', 'twitter:description', safeDesc);
  }

  const headers = new Headers(response.headers);
  headers.delete('content-length');
  headers.delete('content-encoding');
  headers.delete('etag');
  headers.set('cache-control', 'public, max-age=300');
  return new Response(html, { status: response.status, headers });
};
