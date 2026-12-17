import { z } from 'zod';
import { ProfileDto } from '../profile/schemas';

const Email = z.email().trim().toLowerCase();
const Password = z.string().min(8, 'Password must be at least 8 characters').max(72);

export const RegisterBody = z.object({
  name: z.string().trim().min(2).max(80),
  email: Email,
  password: Password,
});

export const LoginBody = z.object({
  email: Email,
  password: z.string().min(1),
});

export const ForgotPasswordBody = z.object({ email: Email });

export const RefreshBody = z.object({ refreshToken: z.string().min(1) });

export const SessionDto = z.object({
  accessToken: z.string(),
  refreshToken: z.string(),
  /** Unix seconds. */
  expiresAt: z.number(),
});

export const AuthResponse = z.object({
  user: ProfileDto,
  /** Null when the project requires email confirmation before first login. */
  session: SessionDto.nullable(),
});

export const MessageResponse = z.object({ message: z.string() });

export type SessionDto = z.infer<typeof SessionDto>;
