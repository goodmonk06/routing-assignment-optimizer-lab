/**
 * Driver management endpoints
 */

import { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { driverService } from '../services/driver-service';

const CreateDriverSchema = z.object({
  name: z.string().min(1),
  email: z.string().email().optional(),
  phone: z.string().optional(),
  licenseNumber: z.string().optional(),
  skills: z.array(z.string()).optional(),
  maxHoursPerDay: z.number().positive().optional(),
});

const UpdateDriverSchema = z.object({
  name: z.string().min(1).optional(),
  email: z.string().email().optional(),
  phone: z.string().optional(),
  licenseNumber: z.string().optional(),
  skills: z.array(z.string()).optional(),
  maxHoursPerDay: z.number().positive().optional(),
  isActive: z.boolean().optional(),
});

const AssignDriverSchema = z.object({
  driverId: z.number(),
  vehicleId: z.number(),
  startDate: z.string().transform(str => new Date(str)),
  endDate: z.string().transform(str => new Date(str)).optional(),
  isPrimary: z.boolean().optional(),
});

export async function driverRoutes(fastify: FastifyInstance) {
  /**
   * POST /api/drivers
   * Create a new driver
   */
  fastify.post('/api/drivers', async (request, reply) => {
    const body = CreateDriverSchema.parse(request.body);
    const driver = await driverService.createDriver(body);
    return reply.code(201).send(driver);
  });

  /**
   * GET /api/drivers
   * List all drivers
   */
  fastify.get<{
    Querystring: { isActive?: string; hasSkill?: string };
  }>('/api/drivers', async (request, reply) => {
    const filters: any = {};

    if (request.query.isActive !== undefined) {
      filters.isActive = request.query.isActive === 'true';
    }

    if (request.query.hasSkill) {
      filters.hasSkill = request.query.hasSkill;
    }

    const drivers = await driverService.listDrivers(filters);
    return reply.send(drivers);
  });

  /**
   * GET /api/drivers/:id
   * Get driver details
   */
  fastify.get<{ Params: { id: string } }>('/api/drivers/:id', async (request, reply) => {
    const driver = await driverService.getDriver(parseInt(request.params.id));
    return reply.send(driver);
  });

  /**
   * PATCH /api/drivers/:id
   * Update driver
   */
  fastify.patch<{ Params: { id: string } }>('/api/drivers/:id', async (request, reply) => {
    const body = UpdateDriverSchema.parse(request.body);
    const driver = await driverService.updateDriver(parseInt(request.params.id), body);
    return reply.send(driver);
  });

  /**
   * DELETE /api/drivers/:id
   * Delete driver
   */
  fastify.delete<{ Params: { id: string } }>('/api/drivers/:id', async (request, reply) => {
    await driverService.deleteDriver(parseInt(request.params.id));
    return reply.code(204).send();
  });

  /**
   * POST /api/drivers/assignments
   * Assign driver to vehicle
   */
  fastify.post('/api/drivers/assignments', async (request, reply) => {
    const body = AssignDriverSchema.parse(request.body);
    const assignment = await driverService.assignToVehicle(body);
    return reply.code(201).send(assignment);
  });

  /**
   * GET /api/drivers/available
   * Get available drivers
   */
  fastify.get<{
    Querystring: { date?: string; skills?: string };
  }>('/api/drivers/available', async (request, reply) => {
    const date = request.query.date ? new Date(request.query.date) : new Date();
    const skills = request.query.skills ? request.query.skills.split(',') : undefined;

    const drivers = await driverService.getAvailableDrivers(date, skills);
    return reply.send(drivers);
  });
}
