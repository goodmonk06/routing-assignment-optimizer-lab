# Integration Guide

This guide explains how to integrate the Routing Assignment Optimizer with other systems in your ecosystem.

## Integration Patterns

### 1. Event-Driven Integration

Subscribe to domain events to react to routing changes:

```typescript
import { eventBus, DomainEventType } from './lib/events/domain-events';

// React to solution generation
eventBus.on(DomainEventType.SOLUTION_GENERATED, async (event) => {
  const { solutionId } = event.payload;

  // Example integrations:
  // - Send notification to drivers
  // - Update ERP system
  // - Trigger mobile app sync
  // - Generate printable route sheets
});

// React to task status changes
eventBus.on(DomainEventType.TASK_STATUS_CHANGED, async (event) => {
  const { taskId, newStatus } = event.payload;

  // Update customer notification system
  // Update inventory management
});
```

### 2. Notification Integration

Replace the stub notification adapter with your system:

```typescript
import { INotificationAdapter, notificationRegistry } from './lib/adapters/notification-adapter';

class TwilioNotificationAdapter implements INotificationAdapter {
  async send(message: NotificationMessage): Promise<void> {
    const client = twilio(accountSid, authToken);

    await client.messages.create({
      body: message.body,
      to: message.to,
      from: twilioNumber,
    });
  }
}

// Set at application startup
notificationRegistry.setAdapter(new TwilioNotificationAdapter());
```

### 3. Geocoding Integration

Integrate with real geocoding services:

```typescript
import { IGeocodingAdapter, geocodingRegistry } from './lib/adapters/geocoding-adapter';

class GoogleMapsGeocoder implements IGeocodingAdapter {
  async geocode(address: string): Promise<GeocodingResult | null> {
    const response = await fetch(
      `https://maps.googleapis.com/maps/api/geocode/json?address=${encodeURIComponent(address)}&key=${apiKey}`
    );

    const data = await response.json();
    if (data.results[0]) {
      const location = data.results[0].geometry.location;
      return {
        lat: location.lat,
        lon: location.lng,
        formattedAddress: data.results[0].formatted_address,
        confidence: 1.0,
      };
    }
    return null;
  }

  async reverseGeocode(lat: number, lon: number): Promise<string | null> {
    // Implementation
  }
}

geocodingRegistry.setAdapter(new GoogleMapsGeocoder());
```

### 4. Custom Solver Integration

Add your proprietary routing algorithm:

```typescript
import { ISolverPlugin, solverRegistry } from './solver/solver-plugin';

class MyCompanySolver implements ISolverPlugin {
  name = 'mycompany-optimizer';
  description = 'Proprietary optimization algorithm';

  async solve(problem: RoutingProblem, options?: SolverOptions): Promise<RoutingSolution> {
    // Call your existing optimization service
    const response = await fetch('https://api.mycompany.com/optimize', {
      method: 'POST',
      body: JSON.stringify(problem),
    });

    const result = await response.json();

    // Transform to RoutingSolution format
    return transformToStandardFormat(result);
  }
}

solverRegistry.register(new MyCompanySolver());
```

## Common Integration Scenarios

### Scenario 1: ERP System Integration

Sync tasks from your ERP system:

```typescript
// Scheduled job (e.g., cron)
async function syncTasksFromERP() {
  const erpOrders = await fetchOrdersFromERP();

  for (const order of erpOrders) {
    // Find or create location
    let location = await prisma.location.findFirst({
      where: { address: order.deliveryAddress },
    });

    if (!location) {
      const geocoded = await geocodingRegistry.getAdapter().geocode(order.deliveryAddress);
      location = await prisma.location.create({
        data: {
          name: order.customerName,
          address: order.deliveryAddress,
          lat: geocoded.lat,
          lon: geocoded.lon,
          locationType: 'CUSTOMER',
        },
      });
    }

    // Create task
    await prisma.task.create({
      data: {
        locationId: location.id,
        demand: order.quantity,
        taskType: 'DELIVERY',
        priority: order.priority,
        status: 'PENDING',
        metaJson: { orderId: order.id },
      },
    });
  }
}
```

### Scenario 2: Mobile Driver App Integration

Expose real-time route updates:

```typescript
// WebSocket endpoint (future enhancement)
fastify.get('/ws/routes/:executionId', { websocket: true }, (connection, req) => {
  const executionId = req.params.executionId;

  // Send initial route data
  connection.send(JSON.stringify(await getRouteExecution(executionId)));

  // Subscribe to updates
  const handler = async (event) => {
    if (event.payload.executionId === executionId) {
      connection.send(JSON.stringify(event.payload));
    }
  };

  eventBus.on(DomainEventType.ROUTE_EXECUTION_UPDATED, handler);

  connection.on('close', () => {
    eventBus.off(DomainEventType.ROUTE_EXECUTION_UPDATED, handler);
  });
});
```

### Scenario 3: Customer Portal Integration

Provide tracking links:

```typescript
// Generate tracking link
async function createTrackingLink(taskId: number): Promise<string> {
  const task = await prisma.task.findUnique({
    where: { id: taskId },
    include: {
      routeExecutionStops: {
        include: {
          routeExecution: {
            include: {
              driver: true,
              vehicle: true,
            },
          },
        },
      },
    },
  });

  const trackingToken = generateSecureToken(taskId);

  // Store token for validation
  await redis.set(`tracking:${trackingToken}`, taskId, 'EX', 86400);

  return `https://tracking.mycompany.com/${trackingToken}`;
}

// Public tracking endpoint
fastify.get('/api/public/track/:token', async (req, reply) => {
  const taskId = await redis.get(`tracking:${req.params.token}`);

  if (!taskId) {
    return reply.code(404).send({ error: 'Invalid tracking link' });
  }

  const task = await prisma.task.findUnique({
    where: { id: parseInt(taskId) },
    include: { routeExecutionStops: true },
  });

  return {
    status: task.status,
    estimatedArrival: calculateETA(task),
    driverLocation: getCurrentDriverLocation(task),
  };
});
```

### Scenario 4: Reporting & Analytics Integration

Export data to your data warehouse:

```typescript
// Daily export job
async function exportToDataWarehouse() {
  const yesterday = new Date(Date.now() - 86400000);

  const executions = await prisma.routeExecution.findMany({
    where: {
      createdAt: { gte: yesterday },
      status: 'COMPLETED',
    },
    include: {
      stops: true,
      vehicle: true,
      driver: true,
      solution: {
        include: {
          plan: true,
        },
      },
    },
  });

  const analyticsData = executions.map(e => ({
    executionId: e.id,
    planName: e.solution.plan.name,
    vehicleName: e.vehicle.name,
    driverName: e.driver?.name,
    plannedDistance: extractPlannedDistance(e.solution),
    actualDistance: calculateActualDistance(e.stops),
    plannedDuration: calculatePlannedDuration(e),
    actualDuration: (e.actualEnd - e.actualStart) / 1000 / 60, // minutes
    stopsCompleted: e.stops.filter(s => s.status === 'COMPLETED').length,
    stopsTotal: e.stops.length,
    deviation: calculateDeviation(e),
  }));

  // Send to data warehouse
  await fetch('https://warehouse.mycompany.com/api/routing_analytics', {
    method: 'POST',
    body: JSON.stringify(analyticsData),
  });
}
```

## API Integration Best Practices

### Authentication

Add JWT authentication to protect your API:

```typescript
import jwt from 'jsonwebtoken';

fastify.addHook('onRequest', async (request, reply) => {
  const publicPaths = ['/health', '/api/public'];
  if (publicPaths.some(p => request.url.startsWith(p))) {
    return;
  }

  const token = request.headers.authorization?.replace('Bearer ', '');

  if (!token) {
    return reply.code(401).send({ error: 'Unauthorized' });
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    request.user = decoded;
  } catch (error) {
    return reply.code(401).send({ error: 'Invalid token' });
  }
});
```

### Rate Limiting

Protect your API from abuse:

```typescript
import rateLimit from '@fastify/rate-limit';

await fastify.register(rateLimit, {
  max: 100,
  timeWindow: '15 minutes',
});
```

### Webhooks

Provide webhook notifications for important events:

```typescript
// Webhook configuration storage
interface WebhookConfig {
  url: string;
  events: DomainEventType[];
  secret: string;
}

// Send webhook
async function sendWebhook(config: WebhookConfig, event: DomainEvent) {
  if (!config.events.includes(event.type)) {
    return;
  }

  const signature = generateHMAC(config.secret, JSON.stringify(event));

  await fetch(config.url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-Webhook-Signature': signature,
    },
    body: JSON.stringify(event),
  });
}
```

## Testing Integrations

Use the test environment:

```typescript
// Test with stub adapters
import { StubNotificationAdapter } from './lib/adapters/notification-adapter';

describe('Integration Tests', () => {
  beforeEach(() => {
    notificationRegistry.setAdapter(new StubNotificationAdapter());
  });

  it('should send notification when solution is generated', async () => {
    // Test implementation
  });
});
```

## Monitoring Integrations

Export metrics to your monitoring system:

```typescript
// Prometheus exporter (example)
fastify.get('/metrics/prometheus', async () => {
  const metrics = metricsCollector.getMetrics();

  let output = '';

  // Format as Prometheus metrics
  Object.entries(metrics.counters).forEach(([key, value]) => {
    output += `${key} ${value}\n`;
  });

  return output;
});
```
