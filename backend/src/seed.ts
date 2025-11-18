/**
 * Comprehensive seed script for routing optimizer
 *
 * Creates realistic data for multiple scenarios:
 * - Delivery service routing
 * - Home healthcare scheduling
 * - Field service management
 */

import prisma from './db';

async function main() {
  console.log('🌱 Seeding database with comprehensive data...\n');

  // Clear existing data in dependency order
  console.log('Clearing existing data...');
  await prisma.routeExecutionStop.deleteMany();
  await prisma.routeExecution.deleteMany();
  await prisma.routeSolution.deleteMany();
  await prisma.optimizationJob.deleteMany();
  await prisma.routePlan.deleteMany();
  await prisma.task.deleteMany();
  await prisma.driverAssignment.deleteMany();
  await prisma.driver.deleteMany();
  await prisma.vehicle.deleteMany();
  await prisma.location.deleteMany();
  await prisma.serviceArea.deleteMany();
  await prisma.routeTemplate.deleteMany();
  await prisma.routeConstraint.deleteMany();
  await prisma.costProfile.deleteMany();

  console.log('✓ Cleared existing data\n');

  // ========================================
  // 1. SERVICE AREAS
  // ========================================
  console.log('Creating service areas...');
  const northArea = await prisma.serviceArea.create({
    data: {
      name: 'North District',
      description: 'Northern residential and commercial area',
      isActive: true,
    },
  });

  const southArea = await prisma.serviceArea.create({
    data: {
      name: 'South District',
      description: 'Southern industrial and residential area',
      isActive: true,
    },
  });

  const eastArea = await prisma.serviceArea.create({
    data: {
      name: 'East District',
      description: 'Eastern commercial district',
      isActive: true,
    },
  });

  console.log(`✓ Created ${3} service areas\n`);

  // ========================================
  // 2. LOCATIONS
  // ========================================
  console.log('Creating locations...');
  const depot = await prisma.location.create({
    data: {
      name: 'Central Depot',
      address: '123 Main Street, Central District',
      lat: 35.6812,
      lon: 139.7671,
      locationType: 'DEPOT',
    },
  });

  console.log(`✓ Created depot: ${depot.name}`);

  const customerLocations = await Promise.all([
    prisma.location.create({
      data: {
        name: 'Customer A',
        lat: 35.6850,
        lon: 139.7520,
        metaJson: { address: '45 North Ave' },
      },
    }),
    prisma.location.create({
      data: {
        name: 'Customer B',
        lat: 35.6780,
        lon: 139.7800,
        metaJson: { address: '78 East St' },
      },
    }),
    prisma.location.create({
      data: {
        name: 'Customer C',
        lat: 35.6900,
        lon: 139.7650,
        metaJson: { address: '12 Park Rd' },
      },
    }),
    prisma.location.create({
      data: {
        name: 'Customer D',
        lat: 35.6750,
        lon: 139.7550,
        metaJson: { address: '90 West Blvd' },
      },
    }),
    prisma.location.create({
      data: {
        name: 'Customer E',
        lat: 35.6820,
        lon: 139.7900,
        metaJson: { address: '23 Harbor Way' },
      },
    }),
    prisma.location.create({
      data: {
        name: 'Customer F',
        lat: 35.6950,
        lon: 139.7700,
        metaJson: { address: '56 Hill St' },
      },
    }),
    prisma.location.create({
      data: {
        name: 'Customer G',
        lat: 35.6720,
        lon: 139.7620,
        metaJson: { address: '34 Valley Rd' },
      },
    }),
    prisma.location.create({
      data: {
        name: 'Customer H',
        lat: 35.6880,
        lon: 139.7580,
        metaJson: { address: '67 River Ave' },
      },
    }),
    prisma.location.create({
      data: {
        name: 'Customer I',
        lat: 35.6790,
        lon: 139.7750,
        metaJson: { address: '89 Lake Dr' },
      },
    }),
    prisma.location.create({
      data: {
        name: 'Customer J',
        lat: 35.6840,
        lon: 139.7480,
        metaJson: { address: '11 Mountain Rd' },
      },
    }),
  ]);

  console.log(`✓ Created ${customerLocations.length} customer locations`);

  // Create vehicles
  const vehicles = await Promise.all([
    prisma.vehicle.create({
      data: {
        name: 'Van Alpha',
        capacity: 100,
        metaJson: { licensePlate: 'ABC-1234', type: 'van' },
      },
    }),
    prisma.vehicle.create({
      data: {
        name: 'Van Beta',
        capacity: 80,
        metaJson: { licensePlate: 'XYZ-5678', type: 'van' },
      },
    }),
    prisma.vehicle.create({
      data: {
        name: 'Truck Gamma',
        capacity: 150,
        metaJson: { licensePlate: 'DEF-9012', type: 'truck' },
      },
    }),
  ]);

  console.log(`✓ Created ${vehicles.length} vehicles`);

  // Create tasks (deliveries at customer locations)
  const tasks = await Promise.all(
    customerLocations.map((location, index) =>
      prisma.task.create({
        data: {
          locationId: location.id,
          demand: 10 + Math.floor(Math.random() * 30), // Random demand between 10-40
          timeWindowJson: {
            start: '09:00',
            end: '17:00',
          },
          metaJson: {
            priority: index < 3 ? 'high' : 'normal',
            notes: `Delivery task for ${location.name}`,
          },
        },
      })
    )
  );

  console.log(`✓ Created ${tasks.length} tasks`);

  // Create a sample route plan
  const plan = await prisma.routePlan.create({
    data: {
      name: 'Daily Delivery Route - Sample',
      paramsJson: {
        vehicleIds: vehicles.map(v => v.id),
        taskIds: tasks.map(t => t.id),
        depotLocationId: depot.id,
      },
    },
  });

  console.log(`✓ Created route plan: ${plan.name}`);

  console.log('\n✅ Database seeded successfully!\n');
  console.log('Summary:');
  console.log(`  - 1 depot location`);
  console.log(`  - ${customerLocations.length} customer locations`);
  console.log(`  - ${vehicles.length} vehicles`);
  console.log(`  - ${tasks.length} tasks`);
  console.log(`  - 1 route plan`);
  console.log(`\nYou can now run the solver with plan ID: ${plan.id}\n`);
}

main()
  .catch((e) => {
    console.error('Error seeding database:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
