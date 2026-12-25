import { getStore } from '@netlify/blobs';
import type { Config } from '@netlify/functions';
import { recordAnalyticsEvent } from './_session';

const STORE_NAME = 'ngift-cards';
const MAX_PAYLOAD_BYTES = 1_500_000;
const MAX_VOICE_CHARS = 1_100_000;
const ID_PATTERN = /^[a-zA-Z0-9_-]{10,24}$/;

interface CardStats {
  views: number;
  lastOpenedAt: string | null;
}

function generateId(length = 12): string {
  const alphabet = 'abcdefghjkmnpqrstuvwxyzABCDEFGHJKMNPQRSTUVWXYZ23456789';
  const bytes = new Uint8Array(length);
  crypto.getRandomValues(bytes);
  let id = '';
  for (let i = 0; i < length; i++) {
    id += alphabet[bytes[i] % alphabet.length];
  }
  return id;
}

export default async (req: Request): Promise<Response> => {
  const headers = {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
  };

  try {
    const store = getStore(STORE_NAME);

    if (req.method === 'POST') {
      const raw = await req.text();
      if (!raw || raw.length > MAX_PAYLOAD_BYTES) {
        return new Response(JSON.stringify({ error: 'Payload too large or empty' }), {
          status: 400,
          headers,
        });
      }

      const parsed = JSON.parse(raw) as Record<string, unknown>;
      if (
        typeof parsed.person !== 'string' ||
        (parsed.org !== undefined && typeof parsed.org !== 'string') ||
        typeof parsed.rep !== 'string' ||
        !parsed.person.trim() ||
        !parsed.rep.trim()
      ) {
        return new Response(JSON.stringify({ error: 'Invalid card payload' }), {
          status: 400,
          headers,
        });
      }

      if (
        parsed.voiceAudio !== undefined &&
        parsed.voiceAudio !== '' &&
        (typeof parsed.voiceAudio !== 'string' ||
          parsed.voiceAudio.length > MAX_VOICE_CHARS ||
          !parsed.voiceAudio.startsWith('data:audio/'))
      ) {
        return new Response(JSON.stringify({ error: 'Invalid voice audio payload' }), {
          status: 400,
          headers,
        });
      }

      const id = generateId(12);
      await store.set(id, raw);
      const initialStats: CardStats = { views: 0, lastOpenedAt: null };
      await store.set(`stats:${id}`, JSON.stringify(initialStats));
      await recordAnalyticsEvent(
        'card_created',
        typeof parsed.occasion === 'string' ? parsed.occasion : 'newyear2027',
      );

      return new Response(JSON.stringify({ id }), { status: 201, headers });
    }

    if (req.method === 'GET') {
      const url = new URL(req.url);

      // Batch stats lookup: GET /api/gift?stats=id1,id2,id3
      const statsParam = url.searchParams.get('stats');
      if (statsParam !== null) {
        const ids = statsParam
          .split(',')
          .map((s) => s.trim())
          .filter((s) => ID_PATTERN.test(s))
          .slice(0, 100);

        const result: Record<string, CardStats> = {};
        await Promise.all(
          ids.map(async (id) => {
            try {
              const rawStats = await store.get(`stats:${id}`, { type: 'text' });
              if (rawStats) {
                result[id] = JSON.parse(rawStats) as CardStats;
              } else {
                result[id] = { views: 0, lastOpenedAt: null };
              }
            } catch {
              result[id] = { views: 0, lastOpenedAt: null };
            }
          }),
        );

        return new Response(JSON.stringify({ stats: result }), { status: 200, headers });
      }

      // Single card fetch + open tracking: GET /api/gift?id=<id>
      const id = url.searchParams.get('id') || '';
      if (!ID_PATTERN.test(id)) {
        return new Response(JSON.stringify({ error: 'Invalid id' }), { status: 400, headers });
      }

      const data = await store.get(id, { type: 'text' });
      if (!data) {
        return new Response(JSON.stringify({ error: 'Card not found' }), { status: 404, headers });
      }

      // Increment open counter unless ?track=0
      if (url.searchParams.get('track') !== '0') {
        try {
          const existingRaw = await store.get(`stats:${id}`, { type: 'text' });
          const current: CardStats = existingRaw
            ? (JSON.parse(existingRaw) as CardStats)
            : { views: 0, lastOpenedAt: null };
          const updated: CardStats = {
            views: (current.views || 0) + 1,
            lastOpenedAt: new Date().toISOString(),
          };
          await store.set(`stats:${id}`, JSON.stringify(updated));
          await recordAnalyticsEvent('card_viewed');
        } catch {
          // Non-blocking stats failure
        }
      }

      return new Response(data, {
        status: 200,
        headers: {
          'Content-Type': 'application/json; charset=utf-8',
          'Cache-Control': 'no-store',
        },
      });
    }

    return new Response(JSON.stringify({ error: 'Method not allowed' }), { status: 405, headers });
  } catch {
    return new Response(JSON.stringify({ error: 'Storage service unavailable' }), {
      status: 500,
      headers,
    });
  }
};

export const config: Config = {
  path: '/api/gift',
};
