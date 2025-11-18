/**
 * Simple VRP solver using nearest-neighbor heuristic
 *
 * Algorithm:
 * 1. For each vehicle (in order):
 *    a. Start at depot
 *    b. Find nearest unassigned task that fits capacity
 *    c. Add to route if found
 *    d. Repeat until no more tasks fit
 * 2. Return solution with routes and metrics
 */

import { haversineDistance } from './distance';
import type {
  RoutingProblem,
  RoutingSolution,
  VehicleRoute,
  RouteStop,
  TaskInfo,
  LocationPoint,
} from './types';

export class VRPSolver {
  /**
   * Solve the VRP using nearest-neighbor heuristic
   */
  solve(problem: RoutingProblem): RoutingSolution {
    const { depot, vehicles, tasks } = problem;

    // Track unassigned tasks
    const unassignedTasks = new Set(tasks.map(t => t.id));
    const routes: VehicleRoute[] = [];

    // Process each vehicle
    for (const vehicle of vehicles) {
      const route = this.buildRouteForVehicle(
        vehicle,
        depot.location,
        tasks.filter(t => unassignedTasks.has(t.id)),
        unassignedTasks
      );

      if (route.stops.length > 0) {
        routes.push(route);
      }
    }

    // Calculate metrics
    const totalDistance = routes.reduce((sum, r) => sum + r.totalDistance, 0);
    const tasksAssigned = routes.reduce((sum, r) => sum + r.stops.length, 0);

    return {
      routes,
      unassignedTasks: Array.from(unassignedTasks),
      metrics: {
        totalDistance,
        totalTime: totalDistance / 40, // Assume 40 km/h average speed
        vehiclesUsed: routes.length,
        tasksAssigned,
        tasksUnassigned: unassignedTasks.size,
      },
    };
  }

  /**
   * Build a route for a single vehicle using nearest-neighbor
   */
  private buildRouteForVehicle(
    vehicle: { id: number; name: string; capacity: number },
    depot: LocationPoint,
    availableTasks: TaskInfo[],
    unassignedTasks: Set<number>
  ): VehicleRoute {
    const stops: RouteStop[] = [];
    let currentLocation = depot;
    let remainingCapacity = vehicle.capacity;
    let totalDistance = 0;

    while (true) {
      // Find nearest task that fits capacity
      const nextTask = this.findNearestTask(
        currentLocation,
        availableTasks.filter(
          t => unassignedTasks.has(t.id) && t.demand <= remainingCapacity
        )
      );

      if (!nextTask) {
        break; // No more feasible tasks
      }

      // Add task to route
      const distance = haversineDistance(
        currentLocation.lat,
        currentLocation.lon,
        nextTask.location.lat,
        nextTask.location.lon
      );

      stops.push({
        taskId: nextTask.id,
        locationId: nextTask.locationId,
        location: nextTask.location,
        demand: nextTask.demand,
      });

      totalDistance += distance;
      remainingCapacity -= nextTask.demand;
      currentLocation = nextTask.location;
      unassignedTasks.delete(nextTask.id);
    }

    // Add return to depot distance
    if (stops.length > 0) {
      const returnDistance = haversineDistance(
        currentLocation.lat,
        currentLocation.lon,
        depot.lat,
        depot.lon
      );
      totalDistance += returnDistance;
    }

    return {
      vehicleId: vehicle.id,
      vehicleName: vehicle.name,
      stops,
      totalDemand: vehicle.capacity - remainingCapacity,
      totalDistance,
    };
  }

  /**
   * Find the nearest task to current location
   */
  private findNearestTask(
    currentLocation: LocationPoint,
    tasks: TaskInfo[]
  ): TaskInfo | null {
    if (tasks.length === 0) return null;

    let nearest = tasks[0];
    let minDistance = haversineDistance(
      currentLocation.lat,
      currentLocation.lon,
      nearest.location.lat,
      nearest.location.lon
    );

    for (let i = 1; i < tasks.length; i++) {
      const distance = haversineDistance(
        currentLocation.lat,
        currentLocation.lon,
        tasks[i].location.lat,
        tasks[i].location.lon
      );

      if (distance < minDistance) {
        minDistance = distance;
        nearest = tasks[i];
      }
    }

    return nearest;
  }
}
