import { getStore } from '@netlify/blobs';
import type { Config } from '@netlify/functions';
import {
  ANALYTICS_STORE,
  getAuthenticatedUser,
  isEnvAdminEmail,
  TICKETS_STORE,
  USERS_STORE,
  type StoredUser,
  type UserRole,
  type UserStatus,
} from './_session';

interface PublicAdminUser {
  id: string;
  email: string;
  name: string;
  teamName: string;
  role: UserRole;
  status: UserStatus;
  verified: boolean;
  createdAt: string;
  cardsCount: number;
}

export default async (req: Request): Promise<Response> => {
  const headers = {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
  };

  try {
    const admin = await getAuthenticatedUser(req);
    if (!admin) {
      return new Response(JSON.stringify({ error: 'Unauthorized' }), { status: 401, headers });
    }
    if (admin.role !== 'admin') {
      return new Response(JSON.stringify({ error: 'Admin access required' }), {
        status: 403,
        headers,
      });
    }

    const usersStore = getStore(USERS_STORE);

    if (req.method === 'GET') {
      // 1. Load all registered users
      const idxRaw = await usersStore.get('meta:user-index', { type: 'text' });
      const emails: string[] = idxRaw ? (JSON.parse(idxRaw) as string[]) : [];
      const teamStore = getStore('ngift-teams');

      const users: PublicAdminUser[] = [];
      for (const email of emails) {
        const uRaw = await usersStore.get(`user:${email}`, { type: 'text' });
        if (!uRaw) continue;
        try {
          const u = JSON.parse(uRaw) as StoredUser;
          const wsRaw = await teamStore.get(`workspace:${u.id}`, { type: 'text' });
          let cardsCount = 0;
          if (wsRaw) {
            const ws = JSON.parse(wsRaw) as { recentCards?: unknown[] };
            cardsCount = Array.isArray(ws.recentCards) ? ws.recentCards.length : 0;
          }
          users.push({
            id: u.id,
            email: u.email,
            name: u.name,
            teamName: u.teamName,
            role: u.role === 'admin' || isEnvAdminEmail(u.email) ? 'admin' : 'user',
            status: u.status || 'active',
            verified: u.verified !== false,
            createdAt: u.createdAt,
            cardsCount,
          });
        } catch {
          // Skip corrupt user record
        }
      }

      users.sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt));

      // 2. Load analytics summary + last 14 days daily traffic
      const analyticsStore = getStore(ANALYTICS_STORE);
      const sumRaw = await analyticsStore.get('summary', { type: 'text' });
      const summary = sumRaw
        ? (JSON.parse(sumRaw) as {
            totalCards: number;
            totalViews: number;
            occasions: Record<string, number>;
          })
        : {
            totalCards: 0,
            totalViews: 0,
            occasions: { newyear2027: 0, christmas: 0, cny: 0, thankyou: 0, birthday: 0 },
          };

      const dailyTraffic: { date: string; cardsCreated: number; cardViews: number }[] = [];
      const now = new Date();
      for (let i = 13; i >= 0; i--) {
        const d = new Date(now.getTime() - i * 86400_000);
        const key = d.toISOString().slice(0, 10);
        const dayRaw = await analyticsStore.get(`day:${key}`, { type: 'text' });
        if (dayRaw) {
          const parsed = JSON.parse(dayRaw) as {
            date: string;
            cardsCreated: number;
            cardViews: number;
          };
          dailyTraffic.push({
            date: key,
            cardsCreated: parsed.cardsCreated || 0,
            cardViews: parsed.cardViews || 0,
          });
        } else {
          dailyTraffic.push({ date: key, cardsCreated: 0, cardViews: 0 });
        }
      }

      // 3. Load tickets count
      const ticketStore = getStore(TICKETS_STORE);
      const ticketsRaw = await ticketStore.get('all-tickets', { type: 'text' });
      const allTickets = ticketsRaw
        ? (JSON.parse(ticketsRaw) as { status: string }[])
        : [];
      const openTickets = allTickets.filter(
        (t) => t.status === 'open' || t.status === 'in_progress',
      ).length;

      return new Response(
        JSON.stringify({
          stats: {
            totalUsers: users.length,
            activeUsers: users.filter((u) => u.status === 'active').length,
            suspendedUsers: users.filter((u) => u.status === 'suspended').length,
            totalCards: summary.totalCards,
            totalViews: summary.totalViews,
            openTickets,
            totalTickets: allTickets.length,
          },
          dailyTraffic,
          occasions: {
            newyear2027: summary.occasions?.newyear2027 || 0,
            christmas: summary.occasions?.christmas || 0,
            cny: summary.occasions?.cny || 0,
            thankyou: summary.occasions?.thankyou || 0,
            birthday: summary.occasions?.birthday || 0,
          },
          stack: {
            frontend: 'React 19 + Vite 6 + Tailwind v4 + Motion + TypeScript',
            hosting: 'Netlify Edge + Serverless Functions (Node 22)',
            storage: 'Netlify Blobs (Cards, Stats, Users, Sessions, OTP, Tickets, Analytics)',
            emailConfigured: Boolean(
              process.env.GAS_MAIL_WEBHOOK_URL?.trim() || process.env.RESEND_API_KEY?.trim(),
            ),
            emailFrom: process.env.GAS_MAIL_WEBHOOK_URL?.trim()
              ? `Google Apps Script (${process.env.MAIL_SENDER_NAME?.trim() || 'ngift Team'})`
              : process.env.MAIL_FROM?.trim() || 'ยังไม่ตั้งค่า (ตั้งค่า GAS_MAIL_WEBHOOK_URL)',
            adminEnvConfigured: Boolean(process.env.ADMIN_EMAILS?.trim()),
          },
          users,
        }),
        { status: 200, headers },
      );
    }

    if (req.method === 'POST') {
      const body = (await req.json().catch(() => null)) as {
        action?: string;
        targetEmail?: string;
        role?: UserRole;
        status?: UserStatus;
      } | null;

      const targetEmail = (body?.targetEmail || '').trim().toLowerCase();
      if (!targetEmail) {
        return new Response(JSON.stringify({ error: 'Target email required' }), {
          status: 400,
          headers,
        });
      }

      if (targetEmail === admin.email) {
        return new Response(
          JSON.stringify({ error: 'Cannot modify or delete your own admin account' }),
          { status: 400, headers },
        );
      }

      if (body?.action === 'update_user') {
        const raw = await usersStore.get(`user:${targetEmail}`, { type: 'text' });
        if (!raw) {
          return new Response(JSON.stringify({ error: 'User not found' }), {
            status: 404,
            headers,
          });
        }
        const stored = JSON.parse(raw) as StoredUser;
        if (body.role === 'admin' || body.role === 'user') {
          stored.role = body.role;
        }
        if (body.status === 'active' || body.status === 'suspended') {
          stored.status = body.status;
        }
        await usersStore.set(`user:${targetEmail}`, JSON.stringify(stored));
        return new Response(JSON.stringify({ ok: true }), { status: 200, headers });
      }

      if (body?.action === 'delete_user') {
        await usersStore.delete(`user:${targetEmail}`).catch(() => {});
        const idxRaw = await usersStore.get('meta:user-index', { type: 'text' });
        if (idxRaw) {
          const emails = (JSON.parse(idxRaw) as string[]).filter((e) => e !== targetEmail);
          await usersStore.set('meta:user-index', JSON.stringify(emails));
        }
        return new Response(JSON.stringify({ ok: true }), { status: 200, headers });
      }

      return new Response(JSON.stringify({ error: 'Unknown action' }), { status: 400, headers });
    }

    return new Response(JSON.stringify({ error: 'Method not allowed' }), { status: 405, headers });
  } catch {
    return new Response(JSON.stringify({ error: 'Admin service unavailable' }), {
      status: 500,
      headers,
    });
  }
};

export const config: Config = {
  path: '/api/admin',
};
