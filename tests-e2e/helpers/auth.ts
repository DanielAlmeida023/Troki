import { randomUUID } from 'node:crypto';
import type { OpaqueHttpClient } from './http-client.js';
import { assertSuccess } from './assertions.js';

export interface UserSession {
  user: {
    id: string;
    email: string;
    fullName: string;
    role: string;
    isFreshman: boolean;
    createdAt?: string;
    [key: string]: unknown;
  };
  token: string;
  csrfToken?: string;
  client: OpaqueHttpClient;
}

export interface CreateSessionOptions {
  email?: string;
  fullName?: string;
  isFreshman?: boolean;
  claimSeedBonus?: boolean;
}

export function extractSessionToken(headers: Headers): string | undefined {
  // Check set-cookie
  const setCookie = headers.get('set-cookie');
  if (setCookie) {
    const match = /troki_session=([^;]+)/.exec(setCookie);
    if (match && match[1]) return decodeURIComponent(match[1]);
  }
  return undefined;
}

let sessionSequence = 1000;

/**
 * Creates an authenticated session for an institutional student user.
 */
export async function createStudentSession(
  client: OpaqueHttpClient,
  options: CreateSessionOptions = {},
): Promise<UserSession> {
  sessionSequence = (sessionSequence % 8999) + 1;
  const code4 = String(1000 + sessionSequence).slice(-4);
  const randNum = Math.floor(100000 + Math.random() * 900000);
  // Lima PUCP student format: 4-digit entry year + 4-digit code (e.g. 20241234@pucp.edu.pe)
  const email = options.email ?? `2024${code4}@pucp.edu.pe`;
  const fullName = options.fullName ?? `Estudiante ${randNum}`;
  const isFreshman = options.isFreshman ?? false;

  const response = await client.post('/api/v1/auth/institutional', {
    email,
    fullName,
    isFreshman,
  });

  assertSuccess(response, 200);

  const token = extractSessionToken(response.headers) || response.data?.token || '';
  const rawUser = response.data?.user || {};
  const user = {
    ...rawUser,
    id: rawUser.id,
    email: rawUser.email,
    fullName: rawUser.full_name ?? rawUser.fullName,
    isFreshman: Boolean(rawUser.is_freshman ?? rawUser.isFreshman),
    role: rawUser.role,
  };

  // Clone client for isolated actor credentials
  const sessionClient = client.clone({ token });

  // If requested, claim the welcome seed bonus
  if (options.claimSeedBonus) {
    try {
      await sessionClient.post('/api/v1/wallet/seed');
    } catch {
      // Ignore if already provisioned or claimed
    }
  }

  return {
    user,
    token,
    csrfToken: response.data?.csrfToken,
    client: sessionClient,
  };
}

/**
 * Creates an authenticated session for a freshman (Cachimbo) student user.
 */
export async function createFreshmanSession(
  client: OpaqueHttpClient,
  options: CreateSessionOptions = {},
): Promise<UserSession> {
  sessionSequence = (sessionSequence % 8999) + 1;
  const code4 = String(1000 + sessionSequence).slice(-4);
  const randNum = Math.floor(100000 + Math.random() * 900000);
  // In 2026 academic year, Cachimbo emails match 2026XXXX@pucp.edu.pe
  return createStudentSession(client, {
    email: options.email ?? `2026${code4}@pucp.edu.pe`,
    fullName: options.fullName ?? `Cachimbo ${randNum}`,
    isFreshman: true,
    claimSeedBonus: options.claimSeedBonus ?? false,
  });
}

/**
 * Creates an authenticated session for a staff/admin user.
 */
export async function createAdminSession(
  client: OpaqueHttpClient,
  options: CreateSessionOptions = {},
): Promise<UserSession> {
  const randNum = Math.floor(100000 + Math.random() * 900000);
  return createStudentSession(client, {
    email: options.email ?? `admin_${randNum}@pucp.edu.pe`,
    fullName: options.fullName ?? `Admin ${randNum}`,
    isFreshman: false,
    claimSeedBonus: false,
  });
}
