/**
 * Comprehensive seed script - Phase 3
 *
 * Run with: npm run db:seed:full -w backend
 */

import prisma from './db';

async function main() {
  console.log('🌱 Seeding comprehensive Phase 3 data...\n');

  // Service Areas
  const areas = await Promise.all([
    prisma.serviceArea.create({ data: { name: 'North District', description: 'Residential area' } }),
    prisma.serviceArea.create({ data: { name: 'South District', description: 'Industrial area' } }),
    prisma.serviceArea.create({ data: { name: 'East District', description: 'Commercial area' } }),
  ]);
  console.log(`✓ Created ${areas.length} service areas`);

  // Locations
  const depot = await prisma.location.create({
    data: {
      name: 'Central Depot',
      address: '123 Main St',
      lat: 35.6812,
      lon: 139.7671,
      locationType: 'DEPOT',
    },
  });

  const locations = [];
  for (let i = 0; i < 15; i++) {
    locations.push(await prisma.location.create({
      data: {
        name: `Location ${String.fromCharCode(65 + i)}`,
        address: `${i + 1} Street ${i}`,
        lat: 35.6812 + (Math.random() - 0.5) * 0.05,
        lon: 139.7671 + (Math.random() - 0.5) * 0.05,
        locationType: 'CUSTOMER',
        serviceAreaId: areas[i % 3].id,
      },
    }));
  }
  console.log(`✓ Created ${locations.length + 1} locations`);

  // Drivers
  const drivers = await Promise.all([
    prisma.driver.create({
      data: {
        name: 'John Smith',
        email: 'john@example.com',
        phone: '555-0001',
        licenseNumber: 'DL-12345',
        skillsJson: ['delivery', 'refrigerated'],
        maxHoursPerDay: 8,
      },
    }),
    prisma.driver.create({
      data: {
        name: 'Maria Garcia',
        email: 'maria@example.com',
        phone: '555-0002',
        licenseNumber: 'DL-23456',
        skillsJson: ['delivery', 'hazmat'],
        maxHoursPerDay: 10,
      },
    }),
    prisma.driver.create({
      data: {
        name: 'David Chen',
        email: 'david@example.com',
        phone: '555-0003',
        licenseNumber: 'DL-34567',
        skillsJson: ['service', 'technical'],
        maxHoursPerDay: 8,
      },
    }),
  ]);
  console.log(`✓ Created ${drivers.length} drivers`);

  // Vehicles
  const vehicles = await Promise.all([
    prisma.vehicle.create({
      data: {
        name: 'Van Alpha',
        licensePlate: 'ABC-1234',
        vehicleType: 'VAN',
        capacity: 100,
        costPerKm: 0.5,
        costPerHour: 15,
      },
    }),
    prisma.vehicle.create({
      data: {
        name: 'Van Beta',
        licensePlate: 'XYZ-5678',
        vehicleType: 'VAN',
        capacity: 80,
        costPerKm: 0.4,
        costPerHour: 12,
      },
    }),
    prisma.vehicle.create({
      data: {
        name: 'Truck Gamma',
        licensePlate: 'DEF-9012',
        vehicleType: 'TRUCK',
        capacity: 150,
        costPerKm: 0.8,
        costPerHour: 20,
      },
    }),
  ]);
  console.log(`✓ Created ${vehicles.length} vehicles`);

  // Driver Assignments
  await Promise.all([
    prisma.driverAssignment.create({
      data: {
        driverId: drivers[0].id,
        vehicleId: vehicles[0].id,
        startDate: new Date('2024-01-01'),
        isPrimary: true,
      },
    }),
    prisma.driverAssignment.create({
      data: {
        driverId: drivers[1].id,
        vehicleId: vehicles[1].id,
        startDate: new Date('2024-01-01'),
        isPrimary: true,
      },
    }),
  ]);
  console.log(`✓ Created driver assignments`);

  // Tasks
  const tasks = [];
  for (let i = 0; i < locations.length; i++) {
    tasks.push(await prisma.task.create({
      data: {
        locationId: locations[i].id,
        taskType: i % 3 === 0 ? 'DELIVERY' : i % 3 === 1 ? 'PICKUP' : 'SERVICE',
        demand: 10 + Math.random() * 30,
        serviceDuration: 15 + Math.floor(Math.random() * 30),
        priority: i < 3 ? 'URGENT' : i < 8 ? 'HIGH' : 'NORMAL',
        status: 'PENDING',
        timeWindowJson: { start: '09:00', end: '17:00' },
        requiredSkills: i % 2 === 0 ? ['delivery'] : ['service'],
      },
    }));
  }
  console.log(`✓ Created ${tasks.length} tasks`);

  // Route Templates
  await prisma.routeTemplate.create({
    data: {
      name: 'Daily Delivery Pattern',
      description: 'Standard daily delivery route template',
      category: 'daily-delivery',
      templateJson: { pattern: 'north-south-sweep' },
    },
  });

  // Cost Profile
  await prisma.costProfile.create({
    data: {
      name: 'Standard Cost Profile',
      description: 'Default cost configuration',
      fuelCostPerKm: 0.15,
      laborCostPerHour: 25,
      vehicleCostPerHour: 10,
      latePenalty: 50,
      unassignedPenalty: 100,
      isDefault: true,
    },
  });

  // Route Constraints
  await Promise.all([
    prisma.routeConstraint.create({
      data: {
        name: 'Time Window Constraint',
        description: 'Enforce delivery time windows',
        constraintType: 'TIME_WINDOW',
        isHard: true,
        configJson: { tolerance: 30 },
      },
    }),
    prisma.routeConstraint.create({
      data: {
        name: 'Vehicle Capacity',
        description: 'Enforce vehicle capacity limits',
        constraintType: 'CAPACITY',
        isHard: true,
        configJson: {},
      },
    }),
  ]);

  // Route Plans
  const plan = await prisma.routePlan.create({
    data: {
      name: 'Daily Delivery Route - North',
      description: 'Optimized delivery route for north district',
      status: 'READY',
      paramsJson: {
        vehicleIds: vehicles.map(v => v.id),
        taskIds: tasks.slice(0, 10).map(t => t.id),
        depotLocationId: depot.id,
      },
    },
  });

  console.log(`\n✅ Comprehensive seed completed!\n`);
  console.log('Summary:');
  console.log(`  - ${areas.length} service areas`);
  console.log(`  - ${locations.length + 1} locations`);
  console.log(`  - ${drivers.length} drivers`);
  console.log(`  - ${vehicles.length} vehicles`);
  console.log(`  - ${tasks.length} tasks`);
  console.log(`  - 1 route template`);
  console.log(`  - 1 cost profile`);
  console.log(`  - 2 route constraints`);
  console.log(`  - 1 route plan`);
  console.log(`\n👉 Run solver with plan ID: ${plan.id}\n`);
}

main()
  .catch(e => {
    console.error('Error seeding:', e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
