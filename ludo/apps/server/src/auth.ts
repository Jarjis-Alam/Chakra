import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { createRemoteJWKSet, decodeProtectedHeader, errors, jwtVerify } from 'jose';

export type VerifiedAuthUser = {
  authUserId: string;
  email?: string;
  googleSub?: string;
  displayName?: string;
  avatarUrl?: string;
};

export type AuthErrorCode = 'INVALID_TOKEN' | 'SESSION_EXPIRED' | 'AUTH_NOT_CONFIGURED' | 'ACCOUNT_MISMATCH';

export class AuthVerificationError extends Error {
  constructor(
    public readonly code: AuthErrorCode,
    message: string
  ) {
    super(message);
    this.name = 'AuthVerificationError';
  }
}

export type AccessTokenVerifier = (
  accessToken: string,
  options?: { checkRevocation?: boolean }
) => Promise<VerifiedAuthUser>;

export function isSupabaseAuthConfigured(): boolean {
  const jwtSecret = process.env.SUPABASE_JWT_SECRET?.trim();
  const supabaseUrl = process.env.SUPABASE_URL?.trim();
  return Boolean(jwtSecret || supabaseUrl);
}

/**
 * Extracts verified identity fields from a decoded Supabase JWT payload.
 * Never consumes unverified tokens.
 */
export function extractVerifiedUser(payload: Record<string, unknown>): VerifiedAuthUser {
  const sub = typeof payload.sub === 'string' ? payload.sub.trim() : '';
  if (!sub) {
    throw new AuthVerificationError('INVALID_TOKEN', 'Access token is missing subject');
  }
  const email = typeof payload.email === 'string' ? payload.email.trim().toLowerCase() : undefined;
  const userMeta =
    typeof payload.user_metadata === 'object' && payload.user_metadata !== null
      ? (payload.user_metadata as Record<string, unknown>)
      : {};
  const googleSub =
    typeof userMeta.provider_id === 'string'
      ? userMeta.provider_id.trim()
      : typeof userMeta.sub === 'string'
      ? userMeta.sub.trim()
      : undefined;
  const displayName =
    typeof userMeta.full_name === 'string'
      ? userMeta.full_name.trim()
      : typeof userMeta.name === 'string'
      ? userMeta.name.trim()
      : email
      ? email.split('@')[0]
      : undefined;
  const avatarUrl =
    typeof userMeta.avatar_url === 'string'
      ? userMeta.avatar_url.trim()
      : typeof userMeta.picture === 'string'
      ? userMeta.picture.trim()
      : undefined;

  return {
    authUserId: sub,
    ...(email ? { email } : {}),
    ...(googleSub ? { googleSub } : {}),
    ...(displayName ? { displayName } : {}),
    ...(avatarUrl ? { avatarUrl } : {}),
  };
}

/**
 * Creates a server-side Supabase JWT verifier using:
 * 1. `SUPABASE_JWT_SECRET` for HS256 tokens (fast local crypto verification), OR
 * 2. Supabase remote JWKS (`${SUPABASE_URL}/auth/v1/.well-known/jwks.json`) for asymmetric tokens,
 * 3. Optional Supabase Admin `getUser()` revocation check when `SUPABASE_SERVICE_ROLE_KEY` is configured.
 */
export function createSupabaseTokenVerifier(): AccessTokenVerifier {
  let jwksUrlCached = '';
  let remoteJwks: ReturnType<typeof createRemoteJWKSet> | null = null;
  let adminUrlCached = '';
  let adminKeyCached = '';
  let adminClient: SupabaseClient | null = null;

  const getJwks = (supabaseUrl: string) => {
    const normalized = supabaseUrl.replace(/\/$/, '');
    const jwksEndpoint = `${normalized}/auth/v1/.well-known/jwks.json`;
    if (!remoteJwks || jwksUrlCached !== jwksEndpoint) {
      jwksUrlCached = jwksEndpoint;
      remoteJwks = createRemoteJWKSet(new URL(jwksEndpoint));
    }
    return remoteJwks;
  };

  const getAdminClient = (supabaseUrl: string, serviceRoleKey: string): SupabaseClient => {
    if (!adminClient || adminUrlCached !== supabaseUrl || adminKeyCached !== serviceRoleKey) {
      adminUrlCached = supabaseUrl;
      adminKeyCached = serviceRoleKey;
      adminClient = createClient(supabaseUrl, serviceRoleKey, {
        auth: { persistSession: false, autoRefreshToken: false },
      });
    }
    return adminClient;
  };

  return async (accessToken: string, options?: { checkRevocation?: boolean }): Promise<VerifiedAuthUser> => {
    const token = String(accessToken || '').trim();
    if (!token || token.length > 4096 || token.split('.').length !== 3) {
      throw new AuthVerificationError('INVALID_TOKEN', 'Malformed authentication token');
    }

    const jwtSecret = process.env.SUPABASE_JWT_SECRET?.trim();
    const supabaseUrl = process.env.SUPABASE_URL?.trim();
    const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();

    if (!jwtSecret && !supabaseUrl) {
      throw new AuthVerificationError(
        'AUTH_NOT_CONFIGURED',
        'Supabase authentication is not configured on the server'
      );
    }

    let alg = '';
    try {
      const header = decodeProtectedHeader(token);
      if (typeof header.alg === 'string') alg = header.alg;
    } catch {
      throw new AuthVerificationError('INVALID_TOKEN', 'Invalid token header');
    }

    if (!alg || alg.toLowerCase() === 'none') {
      throw new AuthVerificationError('INVALID_TOKEN', 'Unsupported authentication token algorithm');
    }

    const expectedIssuer =
      process.env.SUPABASE_JWT_ISSUER?.trim() ||
      (supabaseUrl ? `${supabaseUrl.replace(/\/$/, '')}/auth/v1` : undefined);

    let payload: Record<string, unknown> | null = null;
    try {
      if (alg === 'HS256' && jwtSecret) {
        const verified = await jwtVerify(token, new TextEncoder().encode(jwtSecret), {
          audience: 'authenticated',
          algorithms: ['HS256'],
          ...(expectedIssuer ? { issuer: expectedIssuer } : {}),
        });
        payload = verified.payload as Record<string, unknown>;
      } else if (supabaseUrl && (alg === 'RS256' || alg === 'ES256' || alg === 'EdDSA')) {
        const verified = await jwtVerify(token, getJwks(supabaseUrl), {
          audience: 'authenticated',
          algorithms: ['RS256', 'ES256', 'EdDSA'],
          ...(expectedIssuer ? { issuer: expectedIssuer } : {}),
        });
        payload = verified.payload as Record<string, unknown>;
      } else {
        throw new AuthVerificationError('INVALID_TOKEN', 'Unsupported authentication token algorithm');
      }
    } catch (err) {
      if (err instanceof errors.JWTExpired) {
        throw new AuthVerificationError('SESSION_EXPIRED', 'Your session has expired. Please sign in again.');
      }
      if (!serviceRoleKey || !supabaseUrl) {
        throw err instanceof AuthVerificationError
          ? err
          : new AuthVerificationError('INVALID_TOKEN', 'Authentication token rejected');
      }
    }

    if (!payload && supabaseUrl && serviceRoleKey) {
      const admin = getAdminClient(supabaseUrl, serviceRoleKey);
      const { data, error } = await admin.auth.getUser(token);
      if (error || !data?.user) {
        const msg = error?.message?.toLowerCase() || '';
        if (msg.includes('expired')) {
          throw new AuthVerificationError('SESSION_EXPIRED', 'Your session has expired. Please sign in again.');
        }
        throw new AuthVerificationError('INVALID_TOKEN', 'Authentication token rejected');
      }
      const user = data.user;
      const meta = (user.user_metadata || {}) as Record<string, unknown>;
      return {
        authUserId: user.id,
        ...(user.email ? { email: user.email.toLowerCase() } : {}),
        ...(typeof meta.sub === 'string' ? { googleSub: meta.sub } : {}),
        ...(typeof meta.full_name === 'string'
          ? { displayName: meta.full_name }
          : typeof meta.name === 'string'
          ? { displayName: meta.name }
          : user.email
          ? { displayName: user.email.split('@')[0] }
          : {}),
        ...(typeof meta.avatar_url === 'string' ? { avatarUrl: meta.avatar_url } : {}),
      };
    }

    if (!payload) {
      throw new AuthVerificationError('INVALID_TOKEN', 'Authentication token verification failed');
    }

    // Optional live revocation check during explicit sign-in / linking endpoints
    if (options?.checkRevocation && supabaseUrl && serviceRoleKey) {
      const admin = getAdminClient(supabaseUrl, serviceRoleKey);
      const { data, error } = await admin.auth.getUser(token);
      if (error || !data?.user) {
        throw new AuthVerificationError('SESSION_EXPIRED', 'Session is no longer active');
      }
    }

    return extractVerifiedUser(payload);
  };
}
