import { getStore } from '@netlify/blobs';
import type { Config } from '@netlify/functions';
import { getAuthenticatedUser } from './_session';

const STORE_NAME = 'ngift-teams';
const MAX_PAYLOAD_BYTES = 350_000;

interface WorkspaceRecord {
  userId: string;
  brandKit?: unknown;
  customDomain?: string;
  enable3dTilt?: boolean;
  recentCards?: unknown[];
  updatedAt: string;
}

export default async (req: Request): Promise<Response> => {
  const headers = {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
  };

  try {
    const user = await getAuthenticatedUser(req);
    if (!user) {
      return new Response(JSON.stringify({ error: 'Unauthorized' }), {
        status: 401,
        headers,
      });
    }

    const store = getStore(STORE_NAME);
    const key = `workspace:${user.id}`;

    if (req.method === 'GET') {
      const raw = await store.get(key, { type: 'text' });
      if (!raw) {
        return new Response(
          JSON.stringify({
            brandKit: null,
            customDomain: '',
            enable3dTilt: true,
            recentCards: [],
          }),
          { status: 200, headers },
        );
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

      const patch = JSON.parse(raw) as Partial<WorkspaceRecord>;
      const existingRaw = await store.get(key, { type: 'text' });
      const existing = existingRaw
        ? (JSON.parse(existingRaw) as Partial<WorkspaceRecord>)
        : {};

      const merged: WorkspaceRecord = {
        userId: user.id,
        brandKit: patch.brandKit !== undefined ? patch.brandKit : existing.brandKit ?? null,
        customDomain:
          typeof patch.customDomain === 'string'
            ? patch.customDomain.trim().slice(0, 160)
            : existing.customDomain ?? '',
        enable3dTilt:
          typeof patch.enable3dTilt === 'boolean'
            ? patch.enable3dTilt
            : existing.enable3dTilt ?? true,
        recentCards: Array.isArray(patch.recentCards)
          ? patch.recentCards.slice(0, 100)
          : Array.isArray(existing.recentCards)
            ? existing.recentCards
            : [],
        updatedAt: new Date().toISOString(),
      };

      await store.set(key, JSON.stringify(merged));
      return new Response(JSON.stringify({ ok: true, updatedAt: merged.updatedAt }), {
        status: 200,
        headers,
      });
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
