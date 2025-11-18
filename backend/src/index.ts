/**
 * Main Fastify server
 */

import Fastify from 'fastify';
import cors from '@fastify/cors';
import { planRoutes } from './routes/plans';
import { solutionRoutes } from './routes/solutions';
import { resourceRoutes } from './routes/resources';
import { driverRoutes } from './routes/drivers';
import { errorHandler } from './lib/errors';
import logger from './lib/logger';
import metrics from './lib/metrics';

const PORT = parseInt(process.env.BACKEND_PORT || '3001');
const HOST = process.env.BACKEND_HOST || '0.0.0.0';

async function main() {
  const fastify = Fastify({
    logger,
    disableRequestLogging: false,
  });

  // Register error handler
  fastify.setErrorHandler(errorHandler);

  // Enable CORS
  await fastify.register(cors, {
    origin: process.env.CORS_ORIGIN || true,
    credentials: true,
  });

  // Request logging and metrics
  fastify.addHook('onRequest', async (request, _reply) => {
    request.log.info({ url: request.url, method: request.method }, 'Incoming request');
    metrics.incrementCounter('http_requests_total', 1, {
      method: request.method,
      path: request.routerPath || request.url,
    });
  });

  fastify.addHook('onResponse', async (request, reply) => {
    const responseTime = reply.getResponseTime();
    metrics.recordTiming('http_request', responseTime, {
      method: request.method,
      path: request.routerPath || request.url,
      status: reply.statusCode,
    });
  });

  // Health check
  fastify.get('/health', async () => {
    return {
      status: 'ok',
      timestamp: new Date().toISOString(),
      uptime: process.uptime(),
    };
  });

  // Metrics endpoint
  fastify.get('/metrics', async () => {
    return metrics.getMetrics();
  });

  // Register routes
  await fastify.register(resourceRoutes);
  await fastify.register(driverRoutes);
  await fastify.register(planRoutes);
  await fastify.register(solutionRoutes);

  // Start server
  try {
    await fastify.listen({ port: PORT, host: HOST });
    logger.info(`🚀 Backend server running at http://${HOST}:${PORT}`);
    logger.info(`📊 Health check: http://${HOST}:${PORT}/health`);
    logger.info(`📈 Metrics: http://${HOST}:${PORT}/metrics`);
  } catch (err) {
    logger.error(err, 'Failed to start server');
    process.exit(1);
  }

  // Graceful shutdown
  const signals = ['SIGINT', 'SIGTERM'];
  signals.forEach(signal => {
    process.on(signal, async () => {
      logger.info(`Received ${signal}, shutting down gracefully...`);
      await fastify.close();
      process.exit(0);
    });
  });
}

main();
