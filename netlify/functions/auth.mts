import { randomBytes, randomInt, scryptSync, timingSafeEqual } from 'node:crypto';
import { getStore } from '@netlify/blobs';
import type { Config } from '@netlify/functions';
import { sendOtpEmail, sendWelcomeEmail } from './_email';
import {
  buildSessionCookie,
  getAuthenticatedUser,
  hasEnvAdminList,
  isEnvAdminEmail,
  OTP_STORE,
  parseCookieToken,
  SESSION_TTL_SEC,
  SESSIONS_STORE,
  USERS_STORE,
  type SessionRecord,
  type SessionUser,
  type StoredUser,
  type UserRole,
} from './_session';

interface PendingOtpRecord {
  email: string;
  name: string;
  teamName: string;
  salt: string;
  passwordHash: string;
  otpHash: string;
  otpSalt: string;
  attempts: number;
  expiresAt: string;
}

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const OTP_TTL_MS = 10 * 60 * 1000; // 10 minutes
const MAX_OTP_ATTEMPTS = 5;

function hashSecret(secret: string, salt: string): string {
  return scryptSync(secret, salt, 64).toString('hex');
}

function verifySecret(secret: string, salt: string, expectedHex: string): boolean {
  const actual = Buffer.from(hashSecret(secret, salt), 'hex');
  const expected = Buffer.from(expectedHex, 'hex');
  if (actual.length !== expected.length) return false;
  return timingSafeEqual(actual, expected);
}

async function createSession(user: SessionUser, req: Request): Promise<string> {
  const token = randomBytes(32).toString('hex');
  const now = Date.now();
  const record: SessionRecord = {
    id: user.id,
    email: user.email,
    name: user.name,
    teamName: user.teamName,
    role: user.role,
    createdAt: new Date(now).toISOString(),
    expiresAt: new Date(now + SESSION_TTL_SEC * 1000).toISOString(),
  };
  const sessionStore = getStore(SESSIONS_STORE);
  await sessionStore.set(`session:${token}`, JSON.stringify(record));
  return buildSessionCookie(token, req, SESSION_TTL_SEC);
}

async function addUserToIndex(email: string): Promise<boolean> {
  const usersStore = getStore(USERS_STORE);
  const raw = await usersStore.get('meta:user-index', { type: 'text' });
  const list: string[] = raw ? (JSON.parse(raw) as string[]) : [];
  const isFirstUser = list.length === 0;
  if (!list.includes(email)) {
    list.push(email);
    await usersStore.set('meta:user-index', JSON.stringify(list));
  }
  return isFirstUser;
}

export default async (req: Request): Promise<Response> => {
  const baseHeaders: Record<string, string> = {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
  };

  try {
    if (req.method === 'GET') {
      const user = await getAuthenticatedUser(req);
      return new Response(
        JSON.stringify({ authenticated: Boolean(user), user }),
        { status: 200, headers: baseHeaders },
      );
    }

    if (req.method === 'POST') {
      const body = (await req.json().catch(() => null)) as {
        action?: string;
        email?: string;
        password?: string;
        name?: string;
        teamName?: string;
        otp?: string;
      } | null;

      const action = body?.action || '';

      if (action === 'logout') {
        const token = parseCookieToken(req);
        if (token) {
          const sessionStore = getStore(SESSIONS_STORE);
          await sessionStore.delete(`session:${token}`).catch(() => {});
        }
        return new Response(JSON.stringify({ ok: true }), {
          status: 200,
          headers: {
            ...baseHeaders,
            'Set-Cookie': buildSessionCookie('', req, 0),
          },
        });
      }

      const email = (body?.email || '').trim().toLowerCase();
      if (!EMAIL_PATTERN.test(email)) {
        return new Response(JSON.stringify({ error: 'Invalid email format', code: 'INVALID_EMAIL' }), {
          status: 400,
          headers: baseHeaders,
        });
      }

      const usersStore = getStore(USERS_STORE);
      const otpStore = getStore(OTP_STORE);

      // Step 1 of Registration: validate, create 6-digit OTP, send verification email
      if (action === 'register') {
        const name = (body?.name || '').trim().slice(0, 60);
        const teamName = (body?.teamName || '').trim().slice(0, 80);
        const password = typeof body?.password === 'string' ? body.password : '';

        if (!name || !teamName) {
          return new Response(
            JSON.stringify({ error: 'Name and team name are required', code: 'MISSING_FIELDS' }),
            { status: 400, headers: baseHeaders },
          );
        }
        if (password.length < 8 || password.length > 128) {
          return new Response(
            JSON.stringify({ error: 'Password must be at least 8 characters', code: 'WEAK_PASSWORD' }),
            { status: 400, headers: baseHeaders },
          );
        }

        const existing = await usersStore.get(`user:${email}`, { type: 'text' });
        if (existing) {
          return new Response(
            JSON.stringify({ error: 'Email already registered', code: 'EMAIL_EXISTS' }),
            { status: 409, headers: baseHeaders },
          );
        }

        const salt = randomBytes(16).toString('hex');
        const otpCode = String(randomInt(100000, 1000000));
        const otpSalt = randomBytes(12).toString('hex');

        const pending: PendingOtpRecord = {
          email,
          name,
          teamName,
          salt,
          passwordHash: hashSecret(password, salt),
          otpSalt,
          otpHash: hashSecret(otpCode, otpSalt),
          attempts: 0,
          expiresAt: new Date(Date.now() + OTP_TTL_MS).toISOString(),
        };

        await otpStore.set(`otp:${email}`, JSON.stringify(pending));
        const emailResult = await sendOtpEmail(email, name, otpCode, new URL(req.url).origin);

        return new Response(
          JSON.stringify({
            otpRequired: true,
            email,
            emailSent: emailResult.sent,
            emailProvider: emailResult.provider,
            // Only return preview OTP when email provider is not yet configured in Netlify env
            ...(emailResult.provider === 'unconfigured' ? { devOtp: otpCode } : {}),
          }),
          { status: 200, headers: baseHeaders },
        );
      }

      // Resend OTP for pending registration
      if (action === 'resend_otp') {
        const rawPending = await otpStore.get(`otp:${email}`, { type: 'text' });
        if (!rawPending) {
          return new Response(
            JSON.stringify({ error: 'No pending registration found', code: 'OTP_EXPIRED' }),
            { status: 404, headers: baseHeaders },
          );
        }

        const pending = JSON.parse(rawPending) as PendingOtpRecord;
        const otpCode = String(randomInt(100000, 1000000));
        const otpSalt = randomBytes(12).toString('hex');
        pending.otpSalt = otpSalt;
        pending.otpHash = hashSecret(otpCode, otpSalt);
        pending.attempts = 0;
        pending.expiresAt = new Date(Date.now() + OTP_TTL_MS).toISOString();

        await otpStore.set(`otp:${email}`, JSON.stringify(pending));
        const emailResult = await sendOtpEmail(email, pending.name, otpCode, new URL(req.url).origin);

        return new Response(
          JSON.stringify({
            ok: true,
            emailSent: emailResult.sent,
            emailProvider: emailResult.provider,
            ...(emailResult.provider === 'unconfigured' ? { devOtp: otpCode } : {}),
          }),
          { status: 200, headers: baseHeaders },
        );
      }

      // Step 2 of Registration: verify OTP, activate account, send Welcome email, sign in
      if (action === 'verify_otp') {
        const otpInput = (body?.otp || '').trim();
        if (!/^\d{6}$/.test(otpInput)) {
          return new Response(
            JSON.stringify({ error: 'Invalid OTP format', code: 'INVALID_OTP' }),
            { status: 400, headers: baseHeaders },
          );
        }

        const rawPending = await otpStore.get(`otp:${email}`, { type: 'text' });
        if (!rawPending) {
          return new Response(
            JSON.stringify({ error: 'OTP expired or not found', code: 'OTP_EXPIRED' }),
            { status: 400, headers: baseHeaders },
          );
        }

        const pending = JSON.parse(rawPending) as PendingOtpRecord;
        if (Date.now() > Date.parse(pending.expiresAt)) {
          await otpStore.delete(`otp:${email}`).catch(() => {});
          return new Response(
            JSON.stringify({ error: 'OTP expired', code: 'OTP_EXPIRED' }),
            { status: 400, headers: baseHeaders },
          );
        }

        if (pending.attempts >= MAX_OTP_ATTEMPTS) {
          await otpStore.delete(`otp:${email}`).catch(() => {});
          return new Response(
            JSON.stringify({ error: 'Too many OTP attempts', code: 'OTP_LOCKED' }),
            { status: 429, headers: baseHeaders },
          );
        }

        if (!verifySecret(otpInput, pending.otpSalt, pending.otpHash)) {
          pending.attempts += 1;
          await otpStore.set(`otp:${email}`, JSON.stringify(pending));
          return new Response(
            JSON.stringify({ error: 'Incorrect OTP code', code: 'INVALID_OTP' }),
            { status: 400, headers: baseHeaders },
          );
        }

        // OTP verified! If ADMIN_EMAILS is configured, strictly restrict admin role to it.
        const isFirstUser = await addUserToIndex(email);
        const role: UserRole = hasEnvAdminList()
          ? isEnvAdminEmail(email)
            ? 'admin'
            : 'user'
          : isFirstUser
            ? 'admin'
            : 'user';

        const user: StoredUser = {
          id: `u_${randomBytes(12).toString('hex')}`,
          email: pending.email,
          name: pending.name,
          teamName: pending.teamName,
          role,
          status: 'active',
          verified: true,
          salt: pending.salt,
          passwordHash: pending.passwordHash,
          createdAt: new Date().toISOString(),
        };

        await usersStore.set(`user:${email}`, JSON.stringify(user));
        await otpStore.delete(`otp:${email}`).catch(() => {});

        const origin = new URL(req.url).origin;
        const welcomeRes = await sendWelcomeEmail(user.email, user.name, user.teamName, origin);

        const publicUser: SessionUser = {
          id: user.id,
          email: user.email,
          name: user.name,
          teamName: user.teamName,
          role: user.role,
          status: user.status,
        };
        const cookie = await createSession(publicUser, req);

        return new Response(
          JSON.stringify({
            authenticated: true,
            user: publicUser,
            welcomeEmailSent: welcomeRes.sent,
          }),
          {
            status: 201,
            headers: { ...baseHeaders, 'Set-Cookie': cookie },
          },
        );
      }

      if (action === 'login') {
        const password = typeof body?.password === 'string' ? body.password : '';
        const raw = await usersStore.get(`user:${email}`, { type: 'text' });
        if (!raw) {
          return new Response(
            JSON.stringify({ error: 'Invalid email or password', code: 'INVALID_CREDENTIALS' }),
            { status: 401, headers: baseHeaders },
          );
        }

        const stored = JSON.parse(raw) as StoredUser;
        if (!verifySecret(password, stored.salt, stored.passwordHash)) {
          return new Response(
            JSON.stringify({ error: 'Invalid email or password', code: 'INVALID_CREDENTIALS' }),
            { status: 401, headers: baseHeaders },
          );
        }

        if (stored.status === 'suspended') {
          return new Response(
            JSON.stringify({ error: 'Account suspended', code: 'ACCOUNT_SUSPENDED' }),
            { status: 403, headers: baseHeaders },
          );
        }

        // Ensure legacy users created before index existed are indexed
        const isFirstUser = await addUserToIndex(email);
        const effectiveRole: UserRole =
          stored.role === 'admin' || isFirstUser || isEnvAdminEmail(stored.email)
            ? 'admin'
            : 'user';

        if (stored.role !== effectiveRole) {
          stored.role = effectiveRole;
          await usersStore.set(`user:${email}`, JSON.stringify(stored));
        }

        const publicUser: SessionUser = {
          id: stored.id,
          email: stored.email,
          name: stored.name,
          teamName: stored.teamName,
          role: effectiveRole,
          status: stored.status || 'active',
        };
        const cookie = await createSession(publicUser, req);

        return new Response(JSON.stringify({ authenticated: true, user: publicUser }), {
          status: 200,
          headers: { ...baseHeaders, 'Set-Cookie': cookie },
        });
      }

      return new Response(JSON.stringify({ error: 'Unknown action' }), {
        status: 400,
        headers: baseHeaders,
      });
    }

    return new Response(JSON.stringify({ error: 'Method not allowed' }), {
      status: 405,
      headers: baseHeaders,
    });
  } catch {
    return new Response(JSON.stringify({ error: 'Authentication service unavailable' }), {
      status: 500,
      headers: baseHeaders,
    });
  }
};

export const config: Config = {
  path: '/api/auth',
};
