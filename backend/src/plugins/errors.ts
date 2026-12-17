import fp from 'fastify-plugin';
import type { FastifyError } from 'fastify';
import { hasZodFastifySchemaValidationErrors, isResponseSerializationError } from 'fastify-type-provider-zod';
import { AppError, errorBody, pgConstraintError } from '../lib/errors';

/** Every error leaves the API as `{ statusCode, error, message }`. */
export default fp(async (app) => {
  app.setErrorHandler((err: FastifyError, request, reply) => {
    if (err instanceof AppError) {
      return reply.status(err.statusCode).send(errorBody(err.statusCode, err.message));
    }

    const constraintError = pgConstraintError(err);
    if (constraintError) {
      return reply.status(constraintError.statusCode).send(errorBody(constraintError.statusCode, constraintError.message));
    }

    if (hasZodFastifySchemaValidationErrors(err)) {
      const message = err.validation
        .map((v) => {
          const field = v.instancePath.replace(/^\//, '').replace(/\//g, '.');
          return field ? `${field}: ${v.message}` : (v.message ?? 'Invalid value');
        })
        .join('; ');
      return reply.status(400).send(errorBody(400, `Invalid ${err.validationContext ?? 'request'} — ${message}`));
    }

    if (isResponseSerializationError(err)) {
      request.log.error({ err }, 'response did not match schema');
      return reply.status(500).send(errorBody(500, 'Internal server error'));
    }

    // Fastify's own client errors (bad JSON, payload too large, ...)
    const status = err.statusCode ?? 500;
    if (status < 500) {
      return reply.status(status).send(errorBody(status, err.message));
    }

    request.log.error({ err }, 'unhandled error');
    return reply.status(500).send(errorBody(500, 'Internal server error'));
  });

  app.setNotFoundHandler((request, reply) => {
    reply.status(404).send(errorBody(404, `Route ${request.method} ${request.url} not found`));
  });
});
