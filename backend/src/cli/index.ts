#!/usr/bin/env node
/**
 * CLI tool for routing optimizer
 *
 * Usage:
 *   npm run cli solve <planId>
 *   npm run cli drivers list
 *   npm run cli tasks create --location <id> --demand <n>
 */

import prisma from '../db';
import { solverRegistry } from '../solver/solver-plugin';
import type { RoutingProblem } from '../solver/types';

const args = process.argv.slice(2);
const command = args[0];
const subcommand = args[1];

async function solvePlan(planId: number) {
  console.log(`🔧 Solving plan ${planId}...\n`);

  const plan = await prisma.routePlan.findUnique({ where: { id: planId } });
  if (!plan) {
    console.error(`❌ Plan ${planId} not found`);
    process.exit(1);
  }

  const params = plan.paramsJson as any;

  // Fetch data
  const [vehicles, tasks, depot] = await Promise.all([
    prisma.vehicle.findMany({ where: { id: { in: params.vehicleIds } } }),
    prisma.task.findMany({
      where: { id: { in: params.taskIds } },
      include: { location: true },
    }),
    prisma.location.findUnique({ where: { id: params.depotLocationId } }),
  ]);

  if (!depot) {
    console.error('❌ Depot not found');
    process.exit(1);
  }

  // Build problem
  const problem: RoutingProblem = {
    depot: {
      locationId: depot.id,
      location: { id: depot.id, name: depot.name, lat: depot.lat, lon: depot.lon },
    },
    vehicles: vehicles.map(v => ({ id: v.id, name: v.name, capacity: v.capacity })),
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
    })),
  };

  // Solve
  const solver = solverRegistry.getDefault();
  console.log(`Using solver: ${solver.name}`);
  const solution = await solver.solve(problem);

  // Save
  await prisma.routeSolution.create({
    data: {
      planId: plan.id,
      algorithmUsed: solver.name,
      solutionJson: solution,
      metricsJson: solution.metrics,
      score: solution.metrics.totalDistance,
      isSelected: true,
    },
  });

  console.log('\n✅ Solution generated!\n');
  console.log('Metrics:');
  console.log(`  - Total Distance: ${solution.metrics.totalDistance.toFixed(2)} km`);
  console.log(`  - Vehicles Used: ${solution.metrics.vehiclesUsed}`);
  console.log(`  - Tasks Assigned: ${solution.metrics.tasksAssigned}`);
  console.log(`  - Tasks Unassigned: ${solution.metrics.tasksUnassigned}`);
}

async function listDrivers() {
  const drivers = await prisma.driver.findMany({
    include: { assignments: { include: { vehicle: true } } },
  });

  console.log(`\n📋 Drivers (${drivers.length}):\n`);
  drivers.forEach(d => {
    console.log(`  ${d.id}. ${d.name} (${d.email})`);
    console.log(`     Skills: ${(d.skillsJson as string[]).join(', ')}`);
    console.log(`     Status: ${d.isActive ? '✅ Active' : '❌ Inactive'}`);
    if (d.assignments.length > 0) {
      console.log(`     Vehicle: ${d.assignments[0].vehicle.name}`);
    }
    console.log('');
  });
}

async function listPlans() {
  const plans = await prisma.routePlan.findMany({
    include: { solutions: true },
    orderBy: { createdAt: 'desc' },
  });

  console.log(`\n📋 Route Plans (${plans.length}):\n`);
  plans.forEach(p => {
    console.log(`  ${p.id}. ${p.name}`);
    console.log(`     Status: ${p.status}`);
    console.log(`     Solutions: ${p.solutions.length}`);
    console.log(`     Created: ${p.createdAt.toISOString()}`);
    console.log('');
  });
}

async function showStats() {
  const [locationCount, vehicleCount, driverCount, taskCount, planCount] = await Promise.all([
    prisma.location.count(),
    prisma.vehicle.count(),
    prisma.driver.count(),
    prisma.task.count(),
    prisma.routePlan.count(),
  ]);

  console.log('\n📊 System Statistics:\n');
  console.log(`  Locations: ${locationCount}`);
  console.log(`  Vehicles: ${vehicleCount}`);
  console.log(`  Drivers: ${driverCount}`);
  console.log(`  Tasks: ${taskCount}`);
  console.log(`  Route Plans: ${planCount}`);
  console.log('');
}

async function main() {
  if (!command) {
    console.log('Routing Optimizer CLI\n');
    console.log('Commands:');
    console.log('  solve <planId>    - Solve a route plan');
    console.log('  drivers list      - List all drivers');
    console.log('  plans list        - List all route plans');
    console.log('  stats             - Show system statistics');
    console.log('');
    process.exit(0);
  }

  try {
    switch (command) {
      case 'solve':
        await solvePlan(parseInt(subcommand));
        break;
      case 'drivers':
        if (subcommand === 'list') await listDrivers();
        break;
      case 'plans':
        if (subcommand === 'list') await listPlans();
        break;
      case 'stats':
        await showStats();
        break;
      default:
        console.error(`Unknown command: ${command}`);
        process.exit(1);
    }
  } catch (error) {
    console.error('Error:', error);
    process.exit(1);
  } finally {
    await prisma.$disconnect();
  }
}

main();
