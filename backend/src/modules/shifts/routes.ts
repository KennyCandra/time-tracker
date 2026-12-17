import type { FastifyPluginAsyncZod } from 'fastify-type-provider-zod';
import { z } from 'zod';
import { ErrorResponse, IdParams } from '../../lib/schemas';
import { AllShiftsQuery, CreateShiftBody, MyShiftsQuery, ShiftDto, UpdateShiftBody } from './schemas';

/** /shifts — employee. */
export const shiftRoutes: FastifyPluginAsyncZod = async (app) => {
  const { shifts } = app.services;
  app.addHook('preHandler', app.authenticate);

  app.get('/my', { schema: { querystring: MyShiftsQuery, response: { 200: z.array(ShiftDto) } } }, async (req) =>
    shifts.listMine(req.user.id, req.query),
  );
};

/** /shifts — admin / manager. */
export const shiftAdminRoutes: FastifyPluginAsyncZod = async (app) => {
  const { shifts } = app.services;
  app.addHook('preHandler', app.requireAdmin);

  app.get(
    '/',
    {
      schema: {
        querystring: AllShiftsQuery,
        response: { 200: z.object({ from: z.string(), to: z.string(), shifts: z.array(ShiftDto) }) },
      },
    },
    async (req) => shifts.listAll(req.query),
  );

  app.post(
    '/',
    { schema: { body: CreateShiftBody, response: { 201: ShiftDto, 400: ErrorResponse, 409: ErrorResponse } } },
    async (req, reply) => reply.status(201).send(await shifts.create(req.body)),
  );

  app.patch(
    '/:id',
    { schema: { params: IdParams, body: UpdateShiftBody, response: { 200: ShiftDto, 404: ErrorResponse, 409: ErrorResponse } } },
    async (req) => shifts.update(req.params.id, req.body),
  );
};
