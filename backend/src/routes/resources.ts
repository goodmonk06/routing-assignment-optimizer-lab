/**
 * CRUD endpoints for base resources (locations, vehicles, tasks)
 */

import { FastifyInstance } from 'fastify';
import { z } from 'zod';
import prisma from '../db';

const CreateLocationSchema = z.object({
  name: z.string(),
  lat: z.number(),
  lon: z.number(),
  metaJson: z.record(z.any()).optional(),
});

const CreateVehicleSchema = z.object({
  name: z.string(),
  capacity: z.number().positive(),
  metaJson: z.record(z.any()).optional(),
});

const CreateTaskSchema = z.object({
  locationId: z.number(),
  demand: z.number().positive(),
  timeWindowJson: z.record(z.any()).optional(),
  metaJson: z.record(z.any()).optional(),
});

export async function resourceRoutes(fastify: FastifyInstance) {
  // ===== LOCATIONS =====

  fastify.post('/api/locations', async (request, reply) => {
    try {
      const body = CreateLocationSchema.parse(request.body);
      const location = await prisma.location.create({ data: body });
      return reply.code(201).send(location);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return reply.code(400).send({ error: 'Invalid input', details: error.errors });
      }
      throw error;
    }
  });

  fastify.get('/api/locations', async (request, reply) => {
    const locations = await prisma.location.findMany({
      orderBy: { name: 'asc' },
    });
    return reply.send(locations);
  });

  fastify.get<{ Params: { id: string } }>('/api/locations/:id', async (request, reply) => {
    const location = await prisma.location.findUnique({
      where: { id: parseInt(request.params.id) },
      include: { tasks: true },
    });
    if (!location) {
      return reply.code(404).send({ error: 'Location not found' });
    }
    return reply.send(location);
  });

  // ===== VEHICLES =====

  fastify.post('/api/vehicles', async (request, reply) => {
    try {
      const body = CreateVehicleSchema.parse(request.body);
      const vehicle = await prisma.vehicle.create({ data: body });
      return reply.code(201).send(vehicle);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return reply.code(400).send({ error: 'Invalid input', details: error.errors });
      }
      throw error;
    }
  });

  fastify.get('/api/vehicles', async (request, reply) => {
    const vehicles = await prisma.vehicle.findMany({
      orderBy: { name: 'asc' },
    });
    return reply.send(vehicles);
  });

  fastify.get<{ Params: { id: string } }>('/api/vehicles/:id', async (request, reply) => {
    const vehicle = await prisma.vehicle.findUnique({
      where: { id: parseInt(request.params.id) },
    });
    if (!vehicle) {
      return reply.code(404).send({ error: 'Vehicle not found' });
    }
    return reply.send(vehicle);
  });

  // ===== TASKS =====

  fastify.post('/api/tasks', async (request, reply) => {
    try {
      const body = CreateTaskSchema.parse(request.body);
      const task = await prisma.task.create({
        data: body,
        include: { location: true },
      });
      return reply.code(201).send(task);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return reply.code(400).send({ error: 'Invalid input', details: error.errors });
      }
      throw error;
    }
  });

  fastify.get('/api/tasks', async (request, reply) => {
    const tasks = await prisma.task.findMany({
      include: { location: true },
      orderBy: { id: 'asc' },
    });
    return reply.send(tasks);
  });

  fastify.get<{ Params: { id: string } }>('/api/tasks/:id', async (request, reply) => {
    const task = await prisma.task.findUnique({
      where: { id: parseInt(request.params.id) },
      include: { location: true },
    });
    if (!task) {
      return reply.code(404).send({ error: 'Task not found' });
    }
    return reply.send(task);
  });
}
