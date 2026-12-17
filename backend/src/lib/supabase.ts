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

export const BUCKETS = { avatars: 'avatars', exports: 'exports' } as const;
export const SIGNED_URL_TTL_SECONDS = 60 * 60;
