import { describe, it, expect, beforeEach } from 'vitest';
import { VRPSolver } from './vrp-solver';
import type { RoutingProblem } from './types';

describe('VRPSolver', () => {
  let solver: VRPSolver;

  beforeEach(() => {
    solver = new VRPSolver();
  });

  describe('solve', () => {
    it('should assign tasks to vehicle with sufficient capacity', () => {
      const problem: RoutingProblem = {
        depot: {
          locationId: 1,
          location: { id: 1, name: 'Depot', lat: 0, lon: 0 },
        },
        vehicles: [
          { id: 1, name: 'Van A', capacity: 100 },
        ],
        tasks: [
          {
            id: 1,
            locationId: 2,
            location: { id: 2, name: 'Task 1', lat: 0.01, lon: 0.01 },
            demand: 30,
          },
          {
            id: 2,
            locationId: 3,
            location: { id: 3, name: 'Task 2', lat: 0.02, lon: 0.02 },
            demand: 40,
          },
        ],
      };

      const solution = solver.solve(problem);

      expect(solution.routes).toHaveLength(1);
      expect(solution.routes[0].stops).toHaveLength(2);
      expect(solution.unassignedTasks).toHaveLength(0);
      expect(solution.metrics.tasksAssigned).toBe(2);
      expect(solution.metrics.vehiclesUsed).toBe(1);
    });

    it('should respect vehicle capacity constraints', () => {
      const problem: RoutingProblem = {
        depot: {
          locationId: 1,
          location: { id: 1, name: 'Depot', lat: 0, lon: 0 },
        },
        vehicles: [
          { id: 1, name: 'Van A', capacity: 50 },
        ],
        tasks: [
          {
            id: 1,
            locationId: 2,
            location: { id: 2, name: 'Task 1', lat: 0.01, lon: 0.01 },
            demand: 40,
          },
          {
            id: 2,
            locationId: 3,
            location: { id: 3, name: 'Task 2', lat: 0.02, lon: 0.02 },
            demand: 40,
          },
        ],
      };

      const solution = solver.solve(problem);

      expect(solution.routes).toHaveLength(1);
      expect(solution.routes[0].stops).toHaveLength(1);
      expect(solution.unassignedTasks).toHaveLength(1);
      expect(solution.metrics.tasksAssigned).toBe(1);
      expect(solution.metrics.tasksUnassigned).toBe(1);
    });

    it('should use multiple vehicles when needed', () => {
      const problem: RoutingProblem = {
        depot: {
          locationId: 1,
          location: { id: 1, name: 'Depot', lat: 0, lon: 0 },
        },
        vehicles: [
          { id: 1, name: 'Van A', capacity: 50 },
          { id: 2, name: 'Van B', capacity: 50 },
        ],
        tasks: [
          {
            id: 1,
            locationId: 2,
            location: { id: 2, name: 'Task 1', lat: 0.01, lon: 0.01 },
            demand: 40,
          },
          {
            id: 2,
            locationId: 3,
            location: { id: 3, name: 'Task 2', lat: 0.02, lon: 0.02 },
            demand: 40,
          },
        ],
      };

      const solution = solver.solve(problem);

      expect(solution.routes).toHaveLength(2);
      expect(solution.unassignedTasks).toHaveLength(0);
      expect(solution.metrics.vehiclesUsed).toBe(2);
      expect(solution.metrics.tasksAssigned).toBe(2);
    });

    it('should prefer nearest tasks (greedy nearest-neighbor)', () => {
      const problem: RoutingProblem = {
        depot: {
          locationId: 1,
          location: { id: 1, name: 'Depot', lat: 0, lon: 0 },
        },
        vehicles: [
          { id: 1, name: 'Van A', capacity: 100 },
        ],
        tasks: [
          {
            id: 1,
            locationId: 2,
            location: { id: 2, name: 'Near', lat: 0.001, lon: 0.001 },
            demand: 10,
          },
          {
            id: 2,
            locationId: 3,
            location: { id: 3, name: 'Far', lat: 0.1, lon: 0.1 },
            demand: 10,
          },
        ],
      };

      const solution = solver.solve(problem);

      // First stop should be the nearest task
      expect(solution.routes[0].stops[0].taskId).toBe(1);
    });

    it('should calculate total distance including return to depot', () => {
      const problem: RoutingProblem = {
        depot: {
          locationId: 1,
          location: { id: 1, name: 'Depot', lat: 0, lon: 0 },
        },
        vehicles: [
          { id: 1, name: 'Van A', capacity: 100 },
        ],
        tasks: [
          {
            id: 1,
            locationId: 2,
            location: { id: 2, name: 'Task 1', lat: 0.01, lon: 0.01 },
            demand: 10,
          },
        ],
      };

      const solution = solver.solve(problem);

      // Distance should be greater than 0
      expect(solution.routes[0].totalDistance).toBeGreaterThan(0);
      expect(solution.metrics.totalDistance).toBeGreaterThan(0);
    });

    it('should handle empty task list', () => {
      const problem: RoutingProblem = {
        depot: {
          locationId: 1,
          location: { id: 1, name: 'Depot', lat: 0, lon: 0 },
        },
        vehicles: [
          { id: 1, name: 'Van A', capacity: 100 },
        ],
        tasks: [],
      };

      const solution = solver.solve(problem);

      expect(solution.routes).toHaveLength(0);
      expect(solution.metrics.vehiclesUsed).toBe(0);
      expect(solution.metrics.tasksAssigned).toBe(0);
    });
  });
});
