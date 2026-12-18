import { getStore } from '@netlify/blobs';
import type { Config } from '@netlify/functions';

const STORE_NAME = 'ngift-teams';
const CODE_PATTERN = /^[a-zA-Z0-9_-]{3,32}$/;
const MAX_PAYLOAD_BYTES = 200_000;

export default async (req: Request): Promise<Response> => {
  const headers = {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
  };

  try {
    const store = getStore(STORE_NAME);

    if (req.method === 'GET') {
      const url = new URL(req.url);
      const code = (url.searchParams.get('code') || '').trim().toUpperCase();
      if (!CODE_PATTERN.test(code)) {
        return new Response(JSON.stringify({ error: 'Invalid team code' }), {
          status: 400,
          headers,
        });
      }

      const raw = await store.get(`team:${code}`, { type: 'text' });
      if (!raw) {
        return new Response(JSON.stringify({ error: 'Team preset not found' }), {
          status: 404,
          headers,
        });
      }

      return new Response(raw, { status: 200, headers });
    }

    if (req.method === 'POST') {
      const raw = await req.text();
      if (!raw || raw.length > MAX_PAYLOAD_BYTES) {
        return new Response(JSON.stringify({ error: 'Payload too large or empty' }), {
          status: 400,
          headers,
        });
      }

      const parsed = JSON.parse(raw) as { code?: string };
      const code = typeof parsed.code === 'string' ? parsed.code.trim().toUpperCase() : '';
      if (!CODE_PATTERN.test(code)) {
        return new Response(JSON.stringify({ error: 'Invalid team code' }), {
          status: 400,
          headers,
        });
      }

      await store.set(`team:${code}`, JSON.stringify({ ...parsed, code, updatedAt: new Date().toISOString() }));
      return new Response(JSON.stringify({ ok: true, code }), { status: 200, headers });
    }

    return new Response(JSON.stringify({ error: 'Method not allowed' }), { status: 405, headers });
  } catch {
    return new Response(JSON.stringify({ error: 'Team storage unavailable' }), {
      status: 500,
      headers,
    });
  }
};

export const config: Config = {
  path: '/api/team',
};
