/**
 * Seed database with sample data
 *
 * Scenario: Small city with a depot and 10 delivery tasks
 * Simulates a delivery service or home-visit care routing problem
 */

import prisma from './db';

async function main() {
  console.log('🌱 Seeding database...\n');

  // Clear existing data
  await prisma.routeSolution.deleteMany();
  await prisma.routePlan.deleteMany();
  await prisma.task.deleteMany();
  await prisma.vehicle.deleteMany();
  await prisma.location.deleteMany();

  console.log('✓ Cleared existing data');

  // Create locations (depot + customer sites)
  // Using coordinates roughly around a small city center (abstract coordinates)
  const depot = await prisma.location.create({
    data: {
      name: 'Central Depot',
      lat: 35.6812,
      lon: 139.7671,
      metaJson: { type: 'depot', address: '123 Main St' },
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
