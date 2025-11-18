/**
 * Route solution endpoints
 */

import { FastifyInstance } from 'fastify';
import prisma from '../db';

export async function solutionRoutes(fastify: FastifyInstance) {
  /**
   * GET /api/solutions/:id
   * Get a specific solution with full details
   */
  fastify.get<{ Params: { id: string } }>('/api/solutions/:id', async (request, reply) => {
    const solutionId = parseInt(request.params.id);

    const solution = await prisma.routeSolution.findUnique({
      where: { id: solutionId },
      include: {
        plan: true,
      },
    });

    if (!solution) {
      return reply.code(404).send({ error: 'Solution not found' });
    }

    // Enrich solution with location and vehicle data
    const solutionData = solution.solutionJson as any;
    const plan = solution.plan;
    const params = plan.paramsJson as {
      vehicleIds: number[];
      taskIds: number[];
      depotLocationId: number;
    };

    // Fetch all relevant data for enriched response
    const [vehicles, tasks, depotLocation] = await Promise.all([
      prisma.vehicle.findMany({
        where: { id: { in: params.vehicleIds } },
      }),
      prisma.task.findMany({
        where: { id: { in: params.taskIds } },
        include: { location: true },
      }),
      prisma.location.findUnique({
        where: { id: params.depotLocationId },
      }),
    ]);

    return reply.send({
      id: solution.id,
      planId: solution.planId,
      planName: plan.name,
      createdAt: solution.createdAt,
      solution: solutionData,
      metrics: solution.metricsJson,
      context: {
        depot: depotLocation,
        vehicles,
        tasks,
      },
    });
  });

  /**
   * GET /api/solutions
   * List all solutions
   */
  fastify.get('/api/solutions', async (request, reply) => {
    const solutions = await prisma.routeSolution.findMany({
      orderBy: { createdAt: 'desc' },
      include: {
        plan: true,
      },
    });

    return reply.send(solutions);
  });
}
