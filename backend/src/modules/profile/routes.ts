import type { FastifyPluginAsyncZod } from 'fastify-type-provider-zod';
import { z } from 'zod';
import { badRequest } from '../../lib/errors';
import { ErrorResponse } from '../../lib/schemas';
import { ProfileDto, UserListItem } from './schemas';
import { MAX_AVATAR_BYTES } from './service';

/** Any signed-in user. */
export const profileRoutes: FastifyPluginAsyncZod = async (app) => {
  const { profiles } = app.services;
  app.addHook('preHandler', app.authenticate);

  /** Upload a profile avatar (multipart field `file`) to the private `avatars` bucket. */
  app.post('/me/avatar', { schema: { response: { 200: ProfileDto, 400: ErrorResponse } } }, async (req) => {
    const file = await req.file({ limits: { fileSize: MAX_AVATAR_BYTES, files: 1 } });
    if (!file) throw badRequest('Missing file');
    return profiles.uploadAvatar(req.user.id, { mimetype: file.mimetype, data: await file.toBuffer() });
  });
};

/** Admin / manager. */
export const profileAdminRoutes: FastifyPluginAsyncZod = async (app) => {
  const { profiles } = app.services;
  app.addHook('preHandler', app.requireAdmin);

  /** People list for dashboard filters and the shift planner. */
  app.get('/users', { schema: { response: { 200: z.array(UserListItem) } } }, async () => profiles.listEmployees());
};
