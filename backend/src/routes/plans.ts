/**
 * Route plan endpoints
 */

import { FastifyInstance } from 'fastify';
import { z } from 'zod';
import prisma from '../db';
import { VRPSolver } from '../solver/vrp-solver';
import type { RoutingProblem } from '../solver/types';

const CreatePlanSchema = z.object({
  name: z.string(),
  vehicleIds: z.array(z.number()),
  taskIds: z.array(z.number()),
  depotLocationId: z.number(),
});

export async function planRoutes(fastify: FastifyInstance) {
  /**
   * POST /api/plans
   * Create a new route plan
   */
  fastify.post('/api/plans', async (request, reply) => {
    try {
      const body = CreatePlanSchema.parse(request.body);

      const plan = await prisma.routePlan.create({
        data: {
          name: body.name,
          paramsJson: {
            vehicleIds: body.vehicleIds,
            taskIds: body.taskIds,
            depotLocationId: body.depotLocationId,
          },
        },
      });

      return reply.code(201).send(plan);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return reply.code(400).send({ error: 'Invalid input', details: error.errors });
      }
      throw error;
    }
  });

  /**
   * GET /api/plans
   * List all plans
   */
  fastify.get('/api/plans', async (request, reply) => {
    const plans = await prisma.routePlan.findMany({
      orderBy: { createdAt: 'desc' },
      include: {
        solutions: {
          orderBy: { createdAt: 'desc' },
          take: 1,
        },
      },
    });

    return reply.send(plans);
  });

  /**
   * GET /api/plans/:id
   * Get a specific plan
   */
  fastify.get<{ Params: { id: string } }>('/api/plans/:id', async (request, reply) => {
    const planId = parseInt(request.params.id);

    const plan = await prisma.routePlan.findUnique({
      where: { id: planId },
      include: {
        solutions: {
          orderBy: { createdAt: 'desc' },
        },
      },
    });

    if (!plan) {
      return reply.code(404).send({ error: 'Plan not found' });
    }

    return reply.send(plan);
  });

  /**
   * POST /api/plans/:id/solve
   * Run the solver for a plan and create a solution
   */
  fastify.post<{ Params: { id: string } }>('/api/plans/:id/solve', async (request, reply) => {
    const planId = parseInt(request.params.id);

    // Fetch plan
    const plan = await prisma.routePlan.findUnique({
      where: { id: planId },
    });

    if (!plan) {
      return reply.code(404).send({ error: 'Plan not found' });
    }

    const params = plan.paramsJson as {
      vehicleIds: number[];
      taskIds: number[];
      depotLocationId: number;
    };

    // Fetch required data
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

    if (!depotLocation) {
      return reply.code(400).send({ error: 'Depot location not found' });
    }

    // Build problem
    const problem: RoutingProblem = {
      depot: {
        locationId: depotLocation.id,
        location: {
          id: depotLocation.id,
          name: depotLocation.name,
          lat: depotLocation.lat,
          lon: depotLocation.lon,
        },
      },
      vehicles: vehicles.map(v => ({
        id: v.id,
        name: v.name,
        capacity: v.capacity,
      })),
      tasks: tasks.map(t => ({
        id: t.id,
        locationId: t.locationId,
        location: {
          id: t.location.id,
          name: t.location.name,
          lat: t.location.lat,
          lon: t.location.lon,
        },
        demand: t.demand,
        timeWindow: t.timeWindowJson as any,
      })),
    };

    // Solve
    const solver = new VRPSolver();
    const solution = solver.solve(problem);

    // Store solution
    const routeSolution = await prisma.routeSolution.create({
      data: {
        planId: plan.id,
        solutionJson: solution,
        metricsJson: solution.metrics,
      },
    });

    return reply.code(201).send(routeSolution);
  });
}
