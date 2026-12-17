import type { FastifyPluginAsyncZod } from 'fastify-type-provider-zod';
import { ErrorResponse } from '../../lib/schemas';
import { ProfileDto } from '../profile/schemas';
import { AuthResponse, ForgotPasswordBody, LoginBody, MessageResponse, RefreshBody, RegisterBody, SessionDto } from './schemas';

export const authRoutes: FastifyPluginAsyncZod = async (app) => {
  const { auth, profiles } = app.services;

  app.post(
    '/register',
    { schema: { body: RegisterBody, response: { 201: AuthResponse, 409: ErrorResponse } } },
    async (req, reply) => reply.status(201).send(await auth.register(req.body)),
  );

  app.post(
    '/login',
    { schema: { body: LoginBody, response: { 200: AuthResponse, 401: ErrorResponse } } },
    async (req) => auth.login(req.body),
  );

  app.post(
    '/refresh',
    { schema: { body: RefreshBody, response: { 200: SessionDto, 401: ErrorResponse } } },
    async (req) => auth.refresh(req.body.refreshToken),
  );

  app.post(
    '/forgot-password',
    { schema: { body: ForgotPasswordBody, response: { 200: MessageResponse } } },
    async (req) => auth.forgotPassword(req.body.email),
  );

  app.get(
    '/me',
    { preHandler: app.authenticate, schema: { response: { 200: ProfileDto, 401: ErrorResponse } } },
    async (req) => profiles.getDto(req.user.id),
  );
};
