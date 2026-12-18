import { randomBytes } from 'node:crypto';
import { getStore } from '@netlify/blobs';
import type { Config } from '@netlify/functions';
import { getAuthenticatedUser, TICKETS_STORE } from './_session';

export type TicketStatus = 'open' | 'in_progress' | 'resolved' | 'closed';
export type TicketPriority = 'normal' | 'urgent';
export type TicketCategory = 'bug' | 'usage' | 'link_share' | 'feature';

export interface SupportTicket {
  id: string;
  userId: string;
  userName: string;
  userEmail: string;
  teamName: string;
  subject: string;
  category: TicketCategory;
  priority: TicketPriority;
  description: string;
  status: TicketStatus;
  adminNote: string;
  updatedBy?: string;
  createdAt: string;
  updatedAt: string;
}

const VALID_STATUSES: readonly TicketStatus[] = ['open', 'in_progress', 'resolved', 'closed'];
const VALID_CATEGORIES: readonly TicketCategory[] = ['bug', 'usage', 'link_share', 'feature'];

async function loadAllTickets(): Promise<SupportTicket[]> {
  const store = getStore(TICKETS_STORE);
  const raw = await store.get('all-tickets', { type: 'text' });
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as SupportTicket[]) : [];
  } catch {
    return [];
  }
}

async function saveAllTickets(tickets: SupportTicket[]): Promise<void> {
  const store = getStore(TICKETS_STORE);
  await store.set('all-tickets', JSON.stringify(tickets.slice(0, 500)));
}

export default async (req: Request): Promise<Response> => {
  const headers = {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
  };

  try {
    const user = await getAuthenticatedUser(req);
    if (!user) {
      return new Response(JSON.stringify({ error: 'Unauthorized' }), { status: 401, headers });
    }

    if (req.method === 'GET') {
      const url = new URL(req.url);
      const scope = url.searchParams.get('scope');
      const all = await loadAllTickets();

      if (scope === 'all' && user.role === 'admin') {
        return new Response(JSON.stringify({ tickets: all }), { status: 200, headers });
      }

      const mine = all.filter((t) => t.userId === user.id || t.userEmail === user.email);
      return new Response(JSON.stringify({ tickets: mine }), { status: 200, headers });
    }

    if (req.method === 'POST') {
      const body = (await req.json().catch(() => null)) as {
        subject?: string;
        category?: string;
        priority?: string;
        description?: string;
      } | null;

      const subject = (body?.subject || '').trim().slice(0, 120);
      const description = (body?.description || '').trim().slice(0, 1500);
      const category: TicketCategory = VALID_CATEGORIES.includes(body?.category as TicketCategory)
        ? (body?.category as TicketCategory)
        : 'bug';
      const priority: TicketPriority = body?.priority === 'urgent' ? 'urgent' : 'normal';

      if (!subject || !description) {
        return new Response(JSON.stringify({ error: 'Subject and description are required' }), {
          status: 400,
          headers,
        });
      }

      const now = new Date().toISOString();
      const ticket: SupportTicket = {
        id: `NG-${randomBytes(3).toString('hex').toUpperCase()}`,
        userId: user.id,
        userName: user.name,
        userEmail: user.email,
        teamName: user.teamName,
        subject,
        category,
        priority,
        description,
        status: 'open',
        adminNote: '',
        createdAt: now,
        updatedAt: now,
      };

      const all = await loadAllTickets();
      await saveAllTickets([ticket, ...all]);
      return new Response(JSON.stringify({ ticket }), { status: 201, headers });
    }

    if (req.method === 'PATCH') {
      if (user.role !== 'admin') {
        return new Response(JSON.stringify({ error: 'Admin access required' }), {
          status: 403,
          headers,
        });
      }

      const body = (await req.json().catch(() => null)) as {
        id?: string;
        status?: string;
        adminNote?: string;
      } | null;

      const id = (body?.id || '').trim();
      if (!id) {
        return new Response(JSON.stringify({ error: 'Ticket ID is required' }), {
          status: 400,
          headers,
        });
      }

      const all = await loadAllTickets();
      const idx = all.findIndex((t) => t.id === id);
      if (idx === -1) {
        return new Response(JSON.stringify({ error: 'Ticket not found' }), {
          status: 404,
          headers,
        });
      }

      const current = all[idx];
      const nextStatus: TicketStatus = VALID_STATUSES.includes(body?.status as TicketStatus)
        ? (body?.status as TicketStatus)
        : current.status;
      const nextNote =
        typeof body?.adminNote === 'string'
          ? body.adminNote.trim().slice(0, 1200)
          : current.adminNote;

      const updated: SupportTicket = {
        ...current,
        status: nextStatus,
        adminNote: nextNote,
        updatedBy: user.name,
        updatedAt: new Date().toISOString(),
      };
      all[idx] = updated;
      await saveAllTickets(all);

      return new Response(JSON.stringify({ ticket: updated }), { status: 200, headers });
    }

    return new Response(JSON.stringify({ error: 'Method not allowed' }), { status: 405, headers });
  } catch {
    return new Response(JSON.stringify({ error: 'Ticket service unavailable' }), {
      status: 500,
      headers,
    });
  }
};

export const config: Config = {
  path: '/api/tickets',
};
