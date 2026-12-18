import { getStore } from '@netlify/blobs';
import type { Config } from '@netlify/functions';

const STORE_NAME = 'ngift-cards';
const MAX_PAYLOAD_BYTES = 200_000;
const ID_PATTERN = /^[a-zA-Z0-9_-]{10,24}$/;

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
        typeof parsed.org !== 'string' ||
        typeof parsed.rep !== 'string' ||
        !parsed.person.trim() ||
        !parsed.org.trim() ||
        !parsed.rep.trim()
      ) {
        return new Response(JSON.stringify({ error: 'Invalid card payload' }), {
          status: 400,
          headers,
        });
      }

      const id = generateId(12);
      await store.set(id, raw);
      return new Response(JSON.stringify({ id }), { status: 201, headers });
    }

    if (req.method === 'GET') {
      const url = new URL(req.url);
      const id = url.searchParams.get('id') || '';
      if (!ID_PATTERN.test(id)) {
        return new Response(JSON.stringify({ error: 'Invalid id' }), { status: 400, headers });
      }

      const data = await store.get(id, { type: 'text' });
      if (!data) {
        return new Response(JSON.stringify({ error: 'Card not found' }), { status: 404, headers });
      }

      return new Response(data, {
        status: 200,
        headers: {
          'Content-Type': 'application/json; charset=utf-8',
          'Cache-Control': 'public, max-age=3600',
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
