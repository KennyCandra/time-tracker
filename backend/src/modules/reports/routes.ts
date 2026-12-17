import type { FastifyPluginAsyncZod } from 'fastify-type-provider-zod';
import { KpiDto, SummaryDto, SummaryQuery } from './schemas';

/** Mounted at /reports — admin / manager only. */
export const reportRoutes: FastifyPluginAsyncZod = async (app) => {
  const { reports } = app.services;
  app.addHook('preHandler', app.requireAdmin);

  app.get('/summary', { schema: { querystring: SummaryQuery, response: { 200: SummaryDto } } }, async (req) =>
    reports.summary(req.query),
  );

  app.get('/export', { schema: { querystring: SummaryQuery } }, async (req, reply) => {
    const { filename, csv, storagePath } = await reports.exportCsv(req.query);
    return reply
      .header('Content-Type', 'text/csv; charset=utf-8')
      .header('Content-Disposition', `attachment; filename="${filename}"`)
      .header('X-Export-Path', storagePath)
      .header('Access-Control-Expose-Headers', 'Content-Disposition, X-Export-Path')
      .send(csv);
  });

  app.get('/kpis', { schema: { response: { 200: KpiDto } } }, async () => reports.kpis());
};
