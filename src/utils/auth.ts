import type { SentCardRecord } from '../types/card';
import type { BrandKitPreset } from './storage';

export type UserRole = 'admin' | 'user';
export type UserStatus = 'active' | 'suspended';

export interface TeamUser {
  id: string;
  email: string;
  name: string;
  teamName: string;
  role: UserRole;
  status: UserStatus;
}

export interface AuthResponse {
  ok: boolean;
  user: TeamUser | null;
  otpRequired?: boolean;
  emailSent?: boolean;
  emailProvider?: 'resend' | 'unconfigured';
  devOtp?: string;
  welcomeEmailSent?: boolean;
  code?: string;
  error?: string;
}

export interface TeamWorkspaceData {
  brandKit: BrandKitPreset | null;
  customDomain: string;
  enable3dTilt: boolean;
  recentCards: SentCardRecord[];
  updatedAt?: string;
}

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

export interface AdminUserRow {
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

export interface AdminDashboardData {
  stats: {
    totalUsers: number;
    activeUsers: number;
    suspendedUsers: number;
    totalCards: number;
    totalViews: number;
    openTickets: number;
    totalTickets: number;
  };
  dailyTraffic: { date: string; cardsCreated: number; cardViews: number }[];
  occasions: {
    newyear2027: number;
    christmas: number;
    cny: number;
    thankyou: number;
    birthday: number;
  };
  stack: {
    frontend: string;
    hosting: string;
    storage: string;
    emailConfigured: boolean;
    emailFrom: string;
    adminEnvConfigured: boolean;
  };
  users: AdminUserRow[];
}

export async function fetchCurrentUser(): Promise<TeamUser | null> {
  try {
    const res = await fetch('/api/auth', {
      method: 'GET',
      credentials: 'include',
    });
    if (!res.ok) return null;
    const json = (await res.json()) as { authenticated?: boolean; user?: TeamUser | null };
    return json.authenticated && json.user ? json.user : null;
  } catch {
    return null;
  }
}

export async function registerTeamUser(input: {
  name: string;
  teamName: string;
  email: string;
  password: string;
}): Promise<AuthResponse> {
  try {
    const res = await fetch('/api/auth', {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'register', ...input }),
    });
    const json = (await res.json().catch(() => ({}))) as {
      otpRequired?: boolean;
      emailSent?: boolean;
      emailProvider?: 'resend' | 'unconfigured';
      devOtp?: string;
      code?: string;
      error?: string;
    };
    if (!res.ok || !json.otpRequired) {
      return { ok: false, user: null, code: json.code, error: json.error || 'Registration failed' };
    }
    return {
      ok: true,
      user: null,
      otpRequired: true,
      emailSent: json.emailSent,
      emailProvider: json.emailProvider,
      devOtp: json.devOtp,
    };
  } catch {
    return { ok: false, user: null, code: 'NETWORK_ERROR', error: 'Cannot reach auth service' };
  }
}

export async function verifyTeamOtp(input: {
  email: string;
  otp: string;
}): Promise<AuthResponse> {
  try {
    const res = await fetch('/api/auth', {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'verify_otp', ...input }),
    });
    const json = (await res.json().catch(() => ({}))) as {
      authenticated?: boolean;
      user?: TeamUser;
      welcomeEmailSent?: boolean;
      code?: string;
      error?: string;
    };
    if (!res.ok || !json.user) {
      return { ok: false, user: null, code: json.code, error: json.error || 'OTP verification failed' };
    }
    return {
      ok: true,
      user: json.user,
      welcomeEmailSent: json.welcomeEmailSent,
    };
  } catch {
    return { ok: false, user: null, code: 'NETWORK_ERROR', error: 'Cannot reach auth service' };
  }
}

export async function resendTeamOtp(email: string): Promise<AuthResponse> {
  try {
    const res = await fetch('/api/auth', {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'resend_otp', email }),
    });
    const json = (await res.json().catch(() => ({}))) as {
      ok?: boolean;
      emailSent?: boolean;
      emailProvider?: 'resend' | 'unconfigured';
      devOtp?: string;
      code?: string;
      error?: string;
    };
    if (!res.ok) {
      return { ok: false, user: null, code: json.code, error: json.error || 'Resend failed' };
    }
    return {
      ok: true,
      user: null,
      emailSent: json.emailSent,
      emailProvider: json.emailProvider,
      devOtp: json.devOtp,
    };
  } catch {
    return { ok: false, user: null, code: 'NETWORK_ERROR', error: 'Cannot reach auth service' };
  }
}

export async function loginTeamUser(input: {
  email: string;
  password: string;
}): Promise<AuthResponse> {
  try {
    const res = await fetch('/api/auth', {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'login', ...input }),
    });
    const json = (await res.json().catch(() => ({}))) as {
      authenticated?: boolean;
      user?: TeamUser;
      code?: string;
      error?: string;
    };
    if (!res.ok || !json.user) {
      return { ok: false, user: null, code: json.code, error: json.error || 'Login failed' };
    }
    return { ok: true, user: json.user };
  } catch {
    return { ok: false, user: null, code: 'NETWORK_ERROR', error: 'Cannot reach auth service' };
  }
}

export async function logoutTeamUser(): Promise<void> {
  try {
    await fetch('/api/auth', {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'logout' }),
    });
  } catch {
    // Ignore network errors on logout
  }
}

export async function fetchMyTeamWorkspace(): Promise<TeamWorkspaceData | null> {
  try {
    const res = await fetch('/api/team', {
      method: 'GET',
      credentials: 'include',
    });
    if (!res.ok) return null;
    const json = (await res.json()) as Partial<TeamWorkspaceData>;
    return {
      brandKit: json.brandKit ?? null,
      customDomain: typeof json.customDomain === 'string' ? json.customDomain : '',
      enable3dTilt: typeof json.enable3dTilt === 'boolean' ? json.enable3dTilt : true,
      recentCards: Array.isArray(json.recentCards) ? json.recentCards : [],
      updatedAt: json.updatedAt,
    };
  } catch {
    return null;
  }
}

export async function saveMyTeamWorkspace(
  patch: Partial<TeamWorkspaceData>,
): Promise<boolean> {
  try {
    const res = await fetch('/api/team', {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(patch),
    });
    return res.ok;
  } catch {
    return false;
  }
}

export async function fetchSupportTickets(scope: 'mine' | 'all' = 'mine'): Promise<SupportTicket[]> {
  try {
    const url = scope === 'all' ? '/api/tickets?scope=all' : '/api/tickets';
    const res = await fetch(url, { method: 'GET', credentials: 'include' });
    if (!res.ok) return [];
    const json = (await res.json()) as { tickets?: SupportTicket[] };
    return Array.isArray(json.tickets) ? json.tickets : [];
  } catch {
    return [];
  }
}

export async function createSupportTicket(input: {
  subject: string;
  category: TicketCategory;
  priority: TicketPriority;
  description: string;
}): Promise<SupportTicket | null> {
  try {
    const res = await fetch('/api/tickets', {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(input),
    });
    if (!res.ok) return null;
    const json = (await res.json()) as { ticket?: SupportTicket };
    return json.ticket ?? null;
  } catch {
    return null;
  }
}

export async function updateSupportTicketAdmin(input: {
  id: string;
  status: TicketStatus;
  adminNote: string;
}): Promise<SupportTicket | null> {
  try {
    const res = await fetch('/api/tickets', {
      method: 'PATCH',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(input),
    });
    if (!res.ok) return null;
    const json = (await res.json()) as { ticket?: SupportTicket };
    return json.ticket ?? null;
  } catch {
    return null;
  }
}

export async function fetchAdminDashboard(): Promise<AdminDashboardData | null> {
  try {
    const res = await fetch('/api/admin', { method: 'GET', credentials: 'include' });
    if (!res.ok) return null;
    return (await res.json()) as AdminDashboardData;
  } catch {
    return null;
  }
}

export async function updateAdminUser(input: {
  targetEmail: string;
  role?: UserRole;
  status?: UserStatus;
}): Promise<boolean> {
  try {
    const res = await fetch('/api/admin', {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'update_user', ...input }),
    });
    return res.ok;
  } catch {
    return false;
  }
}

export async function deleteAdminUser(targetEmail: string): Promise<boolean> {
  try {
    const res = await fetch('/api/admin', {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'delete_user', targetEmail }),
    });
    return res.ok;
  } catch {
    return false;
  }
}
