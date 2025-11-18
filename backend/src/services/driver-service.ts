/**
 * Driver management service
 */

import prisma from '../db';
import { NotFoundError, ValidationError } from '../lib/errors';
import logger from '../lib/logger';
import { eventBus, DomainEventType } from '../lib/events/domain-events';

export interface CreateDriverInput {
  name: string;
  email?: string;
  phone?: string;
  licenseNumber?: string;
  skills?: string[];
  maxHoursPerDay?: number;
}

export interface UpdateDriverInput {
  name?: string;
  email?: string;
  phone?: string;
  licenseNumber?: string;
  skills?: string[];
  maxHoursPerDay?: number;
  isActive?: boolean;
}

export interface AssignDriverToVehicleInput {
  driverId: number;
  vehicleId: number;
  startDate: Date;
  endDate?: Date;
  isPrimary?: boolean;
}

export class DriverService {
  /**
   * Create a new driver
   */
  async createDriver(input: CreateDriverInput) {
    logger.info({ input }, 'Creating driver');

    const driver = await prisma.driver.create({
      data: {
        name: input.name,
        email: input.email,
        phone: input.phone,
        licenseNumber: input.licenseNumber,
        skillsJson: input.skills || [],
        maxHoursPerDay: input.maxHoursPerDay || 8,
      },
    });

    logger.info({ driverId: driver.id }, 'Driver created');
    return driver;
  }

  /**
   * Get driver by ID
   */
  async getDriver(id: number) {
    const driver = await prisma.driver.findUnique({
      where: { id },
      include: {
        assignments: {
          include: {
            vehicle: true,
          },
          where: {
            OR: [
              { endDate: null },
              { endDate: { gte: new Date() } },
            ],
          },
        },
      },
    });

    if (!driver) {
      throw new NotFoundError('Driver', id);
    }

    return driver;
  }

  /**
   * List all drivers
   */
  async listDrivers(filters?: { isActive?: boolean; hasSkill?: string }) {
    const where: any = {};

    if (filters?.isActive !== undefined) {
      where.isActive = filters.isActive;
    }

    const drivers = await prisma.driver.findMany({
      where,
      include: {
        assignments: {
          include: {
            vehicle: true,
          },
          where: {
            OR: [
              { endDate: null },
              { endDate: { gte: new Date() } },
            ],
          },
        },
      },
      orderBy: { name: 'asc' },
    });

    // Filter by skill if needed
    if (filters?.hasSkill) {
      return drivers.filter(d => {
        const skills = d.skillsJson as string[];
        return skills.includes(filters.hasSkill!);
      });
    }

    return drivers;
  }

  /**
   * Update driver
   */
  async updateDriver(id: number, input: UpdateDriverInput) {
    const driver = await prisma.driver.findUnique({ where: { id } });
    if (!driver) {
      throw new NotFoundError('Driver', id);
    }

    const updated = await prisma.driver.update({
      where: { id },
      data: {
        name: input.name,
        email: input.email,
        phone: input.phone,
        licenseNumber: input.licenseNumber,
        skillsJson: input.skills,
        maxHoursPerDay: input.maxHoursPerDay,
        isActive: input.isActive,
      },
    });

    logger.info({ driverId: id }, 'Driver updated');
    return updated;
  }

  /**
   * Assign driver to vehicle
   */
  async assignToVehicle(input: AssignDriverToVehicleInput) {
    // Verify driver exists
    const driver = await prisma.driver.findUnique({ where: { id: input.driverId } });
    if (!driver) {
      throw new NotFoundError('Driver', input.driverId);
    }

    // Verify vehicle exists
    const vehicle = await prisma.vehicle.findUnique({ where: { id: input.vehicleId } });
    if (!vehicle) {
      throw new NotFoundError('Vehicle', input.vehicleId);
    }

    // Check for overlapping assignments
    const overlapping = await prisma.driverAssignment.findFirst({
      where: {
        driverId: input.driverId,
        vehicleId: input.vehicleId,
        startDate: { lte: input.endDate || new Date('2100-01-01') },
        OR: [
          { endDate: null },
          { endDate: { gte: input.startDate } },
        ],
      },
    });

    if (overlapping) {
      throw new ValidationError('Driver already assigned to this vehicle in the given period');
    }

    const assignment = await prisma.driverAssignment.create({
      data: {
        driverId: input.driverId,
        vehicleId: input.vehicleId,
        startDate: input.startDate,
        endDate: input.endDate,
        isPrimary: input.isPrimary ?? true,
      },
      include: {
        driver: true,
        vehicle: true,
      },
    });

    await eventBus.publish(DomainEventType.DRIVER_ASSIGNED, {
      driverId: input.driverId,
      vehicleId: input.vehicleId,
      assignmentId: assignment.id,
    });

    logger.info({ assignmentId: assignment.id }, 'Driver assigned to vehicle');
    return assignment;
  }

  /**
   * Get available drivers at a specific time
   */
  async getAvailableDrivers(date: Date, requiredSkills?: string[]) {
    const drivers = await this.listDrivers({ isActive: true });

    // Filter by required skills
    if (requiredSkills && requiredSkills.length > 0) {
      return drivers.filter(d => {
        const driverSkills = d.skillsJson as string[];
        return requiredSkills.every(skill => driverSkills.includes(skill));
      });
    }

    return drivers;
  }

  /**
   * Delete driver
   */
  async deleteDriver(id: number) {
    const driver = await prisma.driver.findUnique({ where: { id } });
    if (!driver) {
      throw new NotFoundError('Driver', id);
    }

    await prisma.driver.delete({ where: { id } });
    logger.info({ driverId: id }, 'Driver deleted');
  }
}

export const driverService = new DriverService();
