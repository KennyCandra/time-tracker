import type { Session } from '@supabase/supabase-js';
import { env } from '../../config/env';
import { AppError, badRequest, conflict, unauthorized } from '../../lib/errors';
import { createAnonClient } from '../../lib/supabase';
import type { ProfileService } from '../profile/service';
import type { ProfileDto } from '../profile/schemas';
import type { SessionDto } from './schemas';

function toSessionDto(session: Session): SessionDto {
  return {
    accessToken: session.access_token,
    refreshToken: session.refresh_token,
    expiresAt: session.expires_at ?? Math.floor(Date.now() / 1000) + session.expires_in,
  };
}

export class AuthService {
  constructor(private readonly profiles: ProfileService) {}

  async register(input: { name: string; email: string; password: string }) {
    const { data, error } = await createAnonClient().auth.signUp({
      email: input.email,
      password: input.password,
      // Read by the `handle_new_user` trigger to fill profiles.name.
      options: { data: { name: input.name } },
    });

    if (error) {
      if (error.code === 'user_already_exists' || error.status === 422) throw conflict('An account with this email already exists');
      if (error.code === 'weak_password') throw badRequest(error.message);
      throw new AppError(error.status && error.status < 500 ? error.status : 502, error.message);
    }
    if (!data.user) throw new AppError(502, 'Registration failed');

    return {
      user: await this.profiles.getDto(data.user.id),
      session: data.session ? toSessionDto(data.session) : null,
    };
  }

  async login(input: { email: string; password: string }): Promise<{ user: ProfileDto; session: SessionDto }> {
    const { data, error } = await createAnonClient().auth.signInWithPassword(input);
    // Same message for unknown email and wrong password — no account enumeration.
    if (error || !data.session) throw unauthorized('Invalid email or password');

    return { user: await this.profiles.getDto(data.user.id), session: toSessionDto(data.session) };
  }

  /** Exchange a refresh token for a new session (access tokens last 1 h). */
  async refresh(refreshToken: string): Promise<SessionDto> {
    const { data, error } = await createAnonClient().auth.refreshSession({ refresh_token: refreshToken });
    if (error || !data.session) throw unauthorized('Session expired, please log in again');
    return toSessionDto(data.session);
  }

  async forgotPassword(email: string): Promise<{ message: string }> {
    const { error } = await createAnonClient().auth.resetPasswordForEmail(email, {
      redirectTo: env.PASSWORD_RESET_REDIRECT_URL,
    });
    // Rate-limit errors are worth surfacing; anything else is hidden so the
    // response never reveals whether the email is registered.
    if (error?.status === 429) throw new AppError(429, 'Too many requests, please try again later');
    return { message: 'If an account exists for this email, a reset link has been sent.' };
  }
}
