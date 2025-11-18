/**
 * Main Fastify server
 */

import Fastify from 'fastify';
import cors from '@fastify/cors';
import { planRoutes } from './routes/plans';
import { solutionRoutes } from './routes/solutions';
import { resourceRoutes } from './routes/resources';

const PORT = parseInt(process.env.BACKEND_PORT || '3001');
const HOST = process.env.BACKEND_HOST || '0.0.0.0';

async function main() {
  const fastify = Fastify({
    logger: {
      level: 'info',
      transport: {
        target: 'pino-pretty',
        options: {
          translateTime: 'HH:MM:ss Z',
          ignore: 'pid,hostname',
        },
      },
    },
  });

  // Enable CORS
  await fastify.register(cors, {
    origin: true, // Allow all origins in development
  });

  // Health check
  fastify.get('/health', async () => {
    return { status: 'ok', timestamp: new Date().toISOString() };
  });

  // Register routes
  await fastify.register(resourceRoutes);
  await fastify.register(planRoutes);
  await fastify.register(solutionRoutes);

  // Start server
  try {
    await fastify.listen({ port: PORT, host: HOST });
    console.log(`\n🚀 Backend server running at http://${HOST}:${PORT}`);
    console.log(`📊 Health check: http://${HOST}:${PORT}/health\n`);
  } catch (err) {
    fastify.log.error(err);
    process.exit(1);
  }
}

main();
