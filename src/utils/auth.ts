import type { SentCardRecord } from '../types/card';
import type { BrandKitPreset } from './storage';

export interface TeamUser {
  id: string;
  email: string;
  name: string;
  teamName: string;
}

export interface AuthResponse {
  ok: boolean;
  user: TeamUser | null;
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
      authenticated?: boolean;
      user?: TeamUser;
      code?: string;
      error?: string;
    };
    if (!res.ok || !json.user) {
      return { ok: false, user: null, code: json.code, error: json.error || 'Registration failed' };
    }
    return { ok: true, user: json.user };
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
