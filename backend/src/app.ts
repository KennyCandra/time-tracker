import 'reflect-metadata';
import Fastify, { type FastifyInstance } from 'fastify';
import cors from '@fastify/cors';
import multipart from '@fastify/multipart';
import { serializerCompiler, validatorCompiler, type ZodTypeProvider } from 'fastify-type-provider-zod';
import type { DataSource } from 'typeorm';
import { env } from './config/env';
import authPlugin from './plugins/auth';
import errorsPlugin from './plugins/errors';
import { AuthService } from './modules/auth/service';
import { authRoutes } from './modules/auth/routes';
import { ProfileService } from './modules/profile/service';
import { profileAdminRoutes, profileRoutes } from './modules/profile/routes';
import { ShiftService } from './modules/shifts/service';
import { shiftAdminRoutes, shiftRoutes } from './modules/shifts/routes';
import { TimeEntryService } from './modules/time-entries/service';
import { breakRoutes, timeEntryAdminRoutes, timeEntryRoutes } from './modules/time-entries/routes';
import { ReportService } from './modules/reports/service';
import { reportRoutes } from './modules/reports/routes';

export interface Services {
  auth: AuthService;
  profiles: ProfileService;
  shifts: ShiftService;
  timeEntries: TimeEntryService;
  reports: ReportService;
}

declare module 'fastify' {
  interface FastifyInstance {
    services: Services;
  }
}

/** Composition root: services are built once and shared by all routes. */
export function buildServices(db: DataSource): Services {
  const profiles = new ProfileService(db);
  return {
    profiles,
    auth: new AuthService(profiles),
    shifts: new ShiftService(db),
    timeEntries: new TimeEntryService(db),
    reports: new ReportService(db),
  };
}

export async function buildApp(db: DataSource): Promise<FastifyInstance> {
  const app = Fastify({
    logger: {
      level: process.env.NODE_ENV === 'test' ? 'silent' : 'info',
      // Never log credentials or tokens.
      redact: ['req.headers.authorization', 'req.body.password'],
    },
  }).withTypeProvider<ZodTypeProvider>();

  app.setValidatorCompiler(validatorCompiler);
  app.setSerializerCompiler(serializerCompiler);

  await app.register(errorsPlugin);
  await app.register(cors, { origin: env.CORS_ORIGINS, methods: ['GET', 'POST', 'PATCH', 'OPTIONS'] });
  await app.register(multipart);
  await app.register(authPlugin);

  app.decorate('services', buildServices(db));

  app.get('/health', async () => ({ status: 'ok' }));

  // Each module exposes an employee plugin and (where needed) an admin plugin;
  // the auth hook is set once per plugin, not per route.
  await app.register(authRoutes, { prefix: '/auth' });
  await app.register(profileRoutes);
  await app.register(profileAdminRoutes);
  await app.register(shiftRoutes, { prefix: '/shifts' });
  await app.register(shiftAdminRoutes, { prefix: '/shifts' });
  await app.register(timeEntryRoutes, { prefix: '/time-entries' });
  await app.register(timeEntryAdminRoutes, { prefix: '/time-entries' });
  await app.register(breakRoutes, { prefix: '/breaks' });
  await app.register(reportRoutes, { prefix: '/reports' });

  return app;
}
