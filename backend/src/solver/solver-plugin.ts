/**
 * Solver plugin architecture
 */

import type { RoutingProblem, RoutingSolution } from './types';
import { VRPSolver } from './vrp-solver';
import logger from '../lib/logger';

export interface ISolverPlugin {
  name: string;
  description: string;
  solve(problem: RoutingProblem, options?: SolverOptions): Promise<RoutingSolution>;
}

export interface SolverOptions {
  maxIterations?: number;
  timeLimit?: number; // seconds
  randomSeed?: number;
  [key: string]: unknown;
}

/**
 * Nearest-neighbor solver plugin (wrapper around existing solver)
 */
export class NearestNeighborSolver implements ISolverPlugin {
  name = 'nearest-neighbor';
  description = 'Greedy nearest-neighbor heuristic';

  async solve(problem: RoutingProblem, _options?: SolverOptions): Promise<RoutingSolution> {
    const solver = new VRPSolver();
    return solver.solve(problem);
  }
}

/**
 * Clarke-Wright savings algorithm (stub implementation)
 */
export class ClarkeWrightSolver implements ISolverPlugin {
  name = 'clarke-wright';
  description = 'Clarke-Wright savings algorithm';

  async solve(problem: RoutingProblem, _options?: SolverOptions): Promise<RoutingSolution> {
    logger.info('Running Clarke-Wright solver (stub - using nearest-neighbor)');
    // TODO: Implement actual Clarke-Wright algorithm
    // For now, fall back to nearest-neighbor
    const fallback = new NearestNeighborSolver();
    return fallback.solve(problem);
  }
}

/**
 * Genetic algorithm solver (stub implementation)
 */
export class GeneticAlgorithmSolver implements ISolverPlugin {
  name = 'genetic-algorithm';
  description = 'Genetic algorithm with evolutionary optimization';

  async solve(problem: RoutingProblem, options?: SolverOptions): Promise<RoutingSolution> {
    const maxIterations = options?.maxIterations || 100;
    logger.info({ maxIterations }, 'Running Genetic Algorithm solver (stub)');

    // TODO: Implement actual genetic algorithm
    // For now, use nearest-neighbor with slight randomization
    const fallback = new NearestNeighborSolver();
    return fallback.solve(problem);
  }
}

/**
 * Solver registry for managing available solvers
 */
class SolverRegistry {
  private solvers: Map<string, ISolverPlugin> = new Map();

  constructor() {
    // Register built-in solvers
    this.register(new NearestNeighborSolver());
    this.register(new ClarkeWrightSolver());
    this.register(new GeneticAlgorithmSolver());
  }

  register(solver: ISolverPlugin): void {
    this.solvers.set(solver.name, solver);
    logger.info({ solverName: solver.name }, 'Solver registered');
  }

  get(name: string): ISolverPlugin | undefined {
    return this.solvers.get(name);
  }

  list(): ISolverPlugin[] {
    return Array.from(this.solvers.values());
  }

  getDefault(): ISolverPlugin {
    return this.get('nearest-neighbor')!;
  }
}

export const solverRegistry = new SolverRegistry();
