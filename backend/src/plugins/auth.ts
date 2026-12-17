import fp from 'fastify-plugin';
import type { FastifyRequest, preHandlerAsyncHookHandler } from 'fastify';
import { createRemoteJWKSet, errors as joseErrors, jwtVerify } from 'jose';
import { env } from '../config/env';
import { forbidden, unauthorized } from '../lib/errors';
import { USER_ROLES, type UserRole } from '../entities';

export interface AuthUser {
  id: string;
  email: string | null;
  role: UserRole;
}

declare module 'fastify' {
  interface FastifyRequest {
    user: AuthUser;
  }
  interface FastifyInstance {
    authenticate: preHandlerAsyncHookHandler;
    requireAdmin: preHandlerAsyncHookHandler;
  }
}

const ADMIN_ROLES: readonly UserRole[] = ['admin', 'manager'];

const issuer = `${env.SUPABASE_URL}/auth/v1`;
const jwks = createRemoteJWKSet(new URL(`${issuer}/.well-known/jwks.json`));

function isRole(value: unknown): value is UserRole {
  return typeof value === 'string' && (USER_ROLES as readonly string[]).includes(value);
}

export async function verifyAccessToken(token: string): Promise<AuthUser> {
  try {
    const { payload } = await jwtVerify(token, jwks, { issuer, audience: 'authenticated' });
    if (!payload.sub) throw unauthorized('Invalid token');
    return {
      id: payload.sub,
      email: typeof payload.email === 'string' ? payload.email : null,
      // `user_role` is added by the custom access token hook (see Init migration).
      role: isRole(payload.user_role) ? payload.user_role : 'employee',
    };
  } catch (err) {
    if (err instanceof joseErrors.JWTExpired) throw unauthorized('Session expired');
    throw unauthorized('Invalid token');
  }
}

async function authenticate(request: FastifyRequest) {
  const header = request.headers.authorization;
  if (!header?.startsWith('Bearer ')) throw unauthorized();
  request.user = await verifyAccessToken(header.slice('Bearer '.length).trim());
}

export default fp(async (app) => {
  app.decorateRequest('user', null as unknown as AuthUser);
  app.decorate('authenticate', authenticate);
  app.decorate('requireAdmin', async (request: FastifyRequest) => {
    await authenticate(request);
    if (!ADMIN_ROLES.includes(request.user.role)) throw forbidden();
  });
});
