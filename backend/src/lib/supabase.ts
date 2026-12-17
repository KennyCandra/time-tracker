import { createClient, SupabaseClient } from '@supabase/supabase-js';
import { env } from '../config/env';

const serverOptions = {
  auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
} as const;

/** Service-role client: Storage uploads, signed URLs, admin user management. Never exposed to clients. */
export const supabaseAdmin: SupabaseClient = createClient(env.SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY, serverOptions);

/**
 * Fresh anon client per auth call. supabase-js keeps the signed-in session in
 * memory, so sharing one client between requests would leak sessions across users.
 */
export function createAnonClient(): SupabaseClient {
  return createClient(env.SUPABASE_URL, env.SUPABASE_ANON_KEY, serverOptions);
}

/**
 * Signed URLs carry their signature in the token, not the host, so the origin can
 * be swapped for one the client can reach (no-op when SUPABASE_PUBLIC_URL is unset).
 */
export function publicFileUrl(signedUrl: string): string {
  return env.SUPABASE_PUBLIC_URL ? signedUrl.replace(env.SUPABASE_URL, env.SUPABASE_PUBLIC_URL) : signedUrl;
}

export const BUCKETS = { avatars: 'avatars', exports: 'exports' } as const;
export const SIGNED_URL_TTL_SECONDS = 60 * 60;
