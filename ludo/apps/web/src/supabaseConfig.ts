/**
 * Supabase environment validation.
 *
 * One implementation, two call sites:
 *  - the browser, once at startup (supabaseClient.ts), so a bad value disables
 *    Google sign-in with an explanation instead of bouncing the user to the
 *    Supabase API host, and
 *  - `vite build` (vite.config.ts), so the same problem is printed in the
 *    Vercel build log rather than being discovered in production.
 *
 * This module never logs or returns key material. Only the key *kind* and the
 * project origin are reported, and both are public values.
 */

export type SupabaseKeyKind =
  | 'publishable'
  | 'legacy-anon'
  | 'legacy-service-role'
  | 'secret'
  | 'unrecognized'
  | 'missing';

export type SupabaseConfigReport = {
  ok: boolean;
  /** Normalised project origin, e.g. https://abcdefgh.supabase.co — empty when invalid. */
  url: string;
  keyKind: SupabaseKeyKind;
  /** The `<ref>` in `<ref>.supabase.co`, or "local" for a local stack. */
  projectRef: string;
  issues: string[];
  warnings: string[];
};

const LOCAL_HOSTS = new Set(['localhost', '127.0.0.1', '0.0.0.0']);

/** Trims whitespace and the quotes some dashboards copy along with the value. */
export function normalizeEnvValue(value: string | null | undefined): string {
  return (value ?? '').trim().replace(/^["']|["']$/g, '');
}

/**
 * Reads the `role` claim of a legacy JWT without verifying it. Only used to
 * refuse a service_role key in the browser bundle; unreadable tokens get a
 * neutral answer.
 */
function readJwtRole(token: string): string | null {
  const parts = token.split('.');
  if (parts.length !== 3) return null;
  try {
    const base64 = parts[1].replace(/-/g, '+').replace(/_/g, '/');
    const padded = base64 + '='.repeat((4 - (base64.length % 4)) % 4);
    const payload = JSON.parse(atob(padded)) as { role?: unknown };
    return typeof payload.role === 'string' ? payload.role : null;
  } catch {
    return null;
  }
}

function classifyKey(key: string): SupabaseKeyKind {
  if (!key) return 'missing';
  if (key.startsWith('sb_publishable_')) return 'publishable';
  if (key.startsWith('sb_secret_')) return 'secret';
  if (key.startsWith('eyJ')) {
    const role = readJwtRole(key);
    if (role === 'service_role') return 'legacy-service-role';
    if (role === 'anon' || role === null) return 'legacy-anon';
    return 'unrecognized';
  }
  return 'unrecognized';
}

export function inspectSupabaseConfig(
  rawUrl: string | null | undefined,
  rawKey: string | null | undefined
): SupabaseConfigReport {
  const issues: string[] = [];
  const warnings: string[] = [];
  const urlValue = normalizeEnvValue(rawUrl);
  const keyValue = normalizeEnvValue(rawKey);
  const keyKind = classifyKey(keyValue);

  let url = '';
  let projectRef = '';

  if (!urlValue) {
    issues.push(
      'VITE_SUPABASE_URL is missing, so the client cannot build Supabase URLs at all.'
    );
  } else {
    // supabase-js derives every endpoint from this value. A pasted REST or Auth
    // endpoint turns /auth/v1/authorize into /rest/v1/auth/v1/authorize, which
    // the API gateway rejects before Auth ever sees it.
    if (/\/rest\/v1\/?$/i.test(urlValue) || /\/auth\/v1\/?$/i.test(urlValue)) {
      issues.push(
        'VITE_SUPABASE_URL includes an API path. Use the bare project URL (https://<ref>.supabase.co), not the REST or Auth endpoint.'
      );
    }

    let parsed: URL | null = null;
    try {
      parsed = new URL(urlValue);
    } catch {
      parsed = null;
    }

    if (!parsed) {
      issues.push(
        'VITE_SUPABASE_URL is not an absolute URL. It must start with https:// (for example https://abcdefghijkl.supabase.co).'
      );
    } else {
      const host = parsed.hostname.toLowerCase();
      const isLocal = LOCAL_HOSTS.has(host);

      if (parsed.protocol !== 'https:' && !isLocal) {
        issues.push('VITE_SUPABASE_URL must use https:// in production.');
      }
      if (parsed.search || parsed.hash) {
        issues.push('VITE_SUPABASE_URL must not contain a query string or hash.');
      }

      if (isLocal) {
        projectRef = 'local';
      } else if (host.endsWith('.supabase.co') && host.length > '.supabase.co'.length) {
        projectRef = host.slice(0, -'.supabase.co'.length);
      } else {
        issues.push(
          `VITE_SUPABASE_URL points at "${host}", which is not a Supabase project host (<ref>.supabase.co).`
        );
      }

      if (parsed.pathname && parsed.pathname !== '/' && !/\/rest\/v1\/?$/i.test(urlValue) && !/\/auth\/v1\/?$/i.test(urlValue)) {
        issues.push(
          'VITE_SUPABASE_URL must be the project origin with no path after the host.'
        );
      }

      url = parsed.origin;
    }
  }

  if (!keyValue) {
    issues.push(
      'VITE_SUPABASE_ANON_KEY is missing. Without a public API key every Supabase request — including the Google sign-in hand-off — is answered by the API gateway with "No API key found in request".'
    );
  } else if (keyKind === 'secret') {
    issues.push(
      'VITE_SUPABASE_ANON_KEY holds a secret key (sb_secret_…). Secret keys are server-only; use the publishable key (sb_publishable_…).'
    );
  } else if (keyKind === 'legacy-service-role') {
    issues.push(
      'VITE_SUPABASE_ANON_KEY holds a service_role key. It bypasses Row Level Security and must never ship to a browser; use the publishable key.'
    );
  } else if (keyKind === 'unrecognized') {
    issues.push(
      'VITE_SUPABASE_ANON_KEY is neither a publishable key (sb_publishable_…) nor a legacy anon JWT, so it is probably truncated or pasted from the wrong field.'
    );
  } else if (keyKind === 'legacy-anon') {
    warnings.push(
      'VITE_SUPABASE_ANON_KEY is a legacy anon JWT. Projects with legacy API keys turned off reject it; the publishable key is preferred.'
    );
  }

  return { ok: issues.length === 0, url, keyKind, projectRef, issues, warnings };
}

/** Safe one-line summary for logs: origin + key kind, never the key itself. */
export function summarizeSupabaseConfig(report: SupabaseConfigReport): string {
  const project = report.projectRef ? `project ${report.projectRef}` : 'no project';
  return `${project}, ${report.keyKind} key`;
}
