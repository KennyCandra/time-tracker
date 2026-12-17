import type { FastifyPluginAsyncZod } from 'fastify-type-provider-zod';
import { ErrorResponse, IdParams } from '../../lib/schemas';
import {
  AllEntriesQuery,
  BreakDto,
  ClockOutDto,
  CorrectEntryBody,
  CurrentStateDto,
  MyEntriesQuery,
  PaginatedEntries,
  TimeEntryDto,
} from './schemas';

/** /time-entries — employee. */
export const timeEntryRoutes: FastifyPluginAsyncZod = async (app) => {
  const { timeEntries } = app.services;
  app.addHook('preHandler', app.authenticate);

  app.get('/current', { schema: { response: { 200: CurrentStateDto } } }, async (req) =>
    timeEntries.current(req.user.id),
  );

  app.post('/clock-in', { schema: { response: { 201: TimeEntryDto, 409: ErrorResponse } } }, async (req, reply) =>
    reply.status(201).send(await timeEntries.clockIn(req.user.id)),
  );

  app.post('/clock-out', { schema: { response: { 200: ClockOutDto, 409: ErrorResponse } } }, async (req) =>
    timeEntries.clockOut(req.user.id),
  );

  app.post(
    '/:id/breaks',
    { schema: { params: IdParams, response: { 201: BreakDto, 404: ErrorResponse, 409: ErrorResponse } } },
    async (req, reply) => reply.status(201).send(await timeEntries.startBreak(req.user.id, req.params.id)),
  );

  app.get('/my', { schema: { querystring: MyEntriesQuery, response: { 200: PaginatedEntries } } }, async (req) =>
    timeEntries.listMine(req.user.id, req.query),
  );
};

/** /time-entries — admin / manager. */
export const timeEntryAdminRoutes: FastifyPluginAsyncZod = async (app) => {
  const { timeEntries } = app.services;
  app.addHook('preHandler', app.requireAdmin);

  app.get('/', { schema: { querystring: AllEntriesQuery, response: { 200: PaginatedEntries } } }, async (req) =>
    timeEntries.listAll(req.query),
  );

  app.patch(
    '/:id',
    {
      schema: {
        params: IdParams,
        body: CorrectEntryBody,
        response: { 200: TimeEntryDto, 400: ErrorResponse, 404: ErrorResponse },
      },
    },
    async (req) => timeEntries.correct(req.user.id, req.params.id, req.body),
  );

  app.patch(
    '/:id/approve',
    { schema: { params: IdParams, response: { 200: TimeEntryDto, 404: ErrorResponse, 409: ErrorResponse } } },
    async (req) => timeEntries.approve(req.params.id),
  );
};

/** /breaks — employee. */
export const breakRoutes: FastifyPluginAsyncZod = async (app) => {
  const { timeEntries } = app.services;
  app.addHook('preHandler', app.authenticate);

  app.patch(
    '/:id/end',
    { schema: { params: IdParams, response: { 200: BreakDto, 404: ErrorResponse, 409: ErrorResponse } } },
    async (req) => timeEntries.endBreak(req.user.id, req.params.id),
  );
};
