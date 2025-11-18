# Architecture Documentation

## Overview

The Routing Assignment Optimizer Lab is built as a layered, extensible system designed to solve Vehicle Routing Problems (VRP) with pluggable algorithms, adapters, and domain-driven design principles.

## System Layers

```
┌─────────────────────────────────────────┐
│          Frontend (Next.js)             │
│  ┌─────────────────────────────────┐   │
│  │  Visualization │  Forms │  UI   │   │
│  └─────────────────────────────────┘   │
└─────────────────┬───────────────────────┘
                  │ HTTP/REST
┌─────────────────▼───────────────────────┐
│        Backend API (Fastify)            │
│  ┌───────────────────────────────────┐  │
│  │  Routes │ Validation │ Auth       │  │
│  └──────────────┬────────────────────┘  │
│                 │                        │
│  ┌──────────────▼────────────────────┐  │
│  │      Domain Services              │  │
│  │  ┌────────┬────────┬──────────┐  │  │
│  │  │Drivers │Plans   │Execution │  │  │
│  │  └────────┴────────┴──────────┘  │  │
│  └──────────────┬────────────────────┘  │
│                 │                        │
│  ┌──────────────▼────────────────────┐  │
│  │      Solver Engine                │  │
│  │  ┌─────────────────────────────┐ │  │
│  │  │ Plugins: NN │ CW │ GA       │ │  │
│  │  └─────────────────────────────┘ │  │
│  └──────────────┬────────────────────┘  │
│                 │                        │
│  ┌──────────────▼────────────────────┐  │
│  │      Adapters & Integrations      │  │
│  │  ┌────────────────────────────┐  │  │
│  │  │ Notify │ Geocode │ Metrics │  │  │
│  │  └────────────────────────────┘  │  │
│  └──────────────┬────────────────────┘  │
└─────────────────┼───────────────────────┘
                  │
┌─────────────────▼───────────────────────┐
│       Database (PostgreSQL)             │
│  ┌───────────────────────────────────┐  │
│  │ Core │ Routing │ Execution │ Config│  │
│  └───────────────────────────────────┘  │
└─────────────────────────────────────────┘
```

## Core Components

### 1. Domain Models

**Core Entities:**
- **Location**: Physical points (depots, customer sites)
- **Vehicle**: Fleet units with capacity and cost profiles
- **Driver**: Operators with skills and availability
- **Task**: Jobs requiring service at locations

**Routing Entities:**
- **RoutePlan**: Input configuration for optimization
- **RouteSolution**: Solver output with optimized routes
- **OptimizationJob**: Async job tracking
- **RouteTemplate**: Reusable patterns

**Execution Entities:**
- **RouteExecution**: Actual vs. planned tracking
- **RouteExecutionStop**: Individual stop tracking

**Configuration:**
- **ServiceArea**: Geographic territories
- **RouteConstraint**: Flexible constraint modeling
- **CostProfile**: Cost modeling for optimization

### 2. Solver Architecture

The system uses a plugin-based solver architecture:

```typescript
interface ISolverPlugin {
  name: string;
  description: string;
  solve(problem: RoutingProblem, options?: SolverOptions): Promise<RoutingSolution>;
}
```

**Built-in Solvers:**
- **NearestNeighborSolver**: Greedy heuristic (default)
- **ClarkeWrightSolver**: Savings algorithm (stub)
- **GeneticAlgorithmSolver**: Evolutionary approach (stub)

**Extension Point**: Register custom solvers via `solverRegistry.register(solver)`

### 3. Adapter System

Adapters provide integration points for external systems:

**Notification Adapter:**
```typescript
interface INotificationAdapter {
  send(message: NotificationMessage): Promise<void>;
}
```
Implementations: Stub, Console, Webhook

**Geocoding Adapter:**
```typescript
interface IGeocodingAdapter {
  geocode(address: string): Promise<GeocodingResult | null>;
  reverseGeocode(lat: number, lon: number): Promise<string | null>;
}
```
Implementations: Stub, Mock

**Metrics Adapter:**
- Built-in in-memory metrics collector
- Extensible to Prometheus, DataDog, etc.

### 4. Event System

Domain events enable loose coupling:

```typescript
eventBus.on(DomainEventType.SOLUTION_GENERATED, async (event) => {
  // React to solution generation
});
```

**Events:**
- ROUTE_PLAN_CREATED
- SOLUTION_GENERATED
- TASK_STATUS_CHANGED
- DRIVER_ASSIGNED
- etc.

## Data Flow

### Typical Route Planning Flow

```
1. User creates RoutePlan
   ↓
2. System validates vehicles, tasks, depot
   ↓
3. Plan status → READY
   ↓
4. User triggers solve
   ↓
5. OptimizationJob created
   ↓
6. Solver plugin processes problem
   ↓
7. RouteSolution created
   ↓
8. Event: SOLUTION_GENERATED
   ↓
9. Frontend displays routes
```

### Route Execution Flow

```
1. RouteSolution selected
   ↓
2. RouteExecution created with driver assignment
   ↓
3. Driver starts route → status: IN_PROGRESS
   ↓
4. Each stop tracked via RouteExecutionStop
   ↓
5. Arrival/departure times recorded
   ↓
6. Deviations noted
   ↓
7. Route completion → status: COMPLETED
   ↓
8. Metrics calculated (actual vs. planned)
```

## Database Schema

### Entity Relationships

```
ServiceArea 1 ──→ * Location
Location 1 ──→ * Task
Vehicle 1 ──→ * DriverAssignment
Driver 1 ──→ * DriverAssignment
Vehicle * ←── 1 DriverAssignment
Driver * ←── 1 DriverAssignment

RoutePlan 1 ──→ * RouteSolution
RoutePlan 1 ──→ * OptimizationJob
RoutePlan * ←── 1 RouteTemplate

RouteSolution 1 ──→ * RouteExecution
RouteExecution 1 ──→ * RouteExecutionStop
RouteExecution * ──→ 1 Vehicle
RouteExecution * ──→ 1 Driver
RouteExecutionStop * ──→ 1 Task
```

## API Architecture

### RESTful Endpoints

**Resource Management:**
- `/api/locations` - Location CRUD
- `/api/vehicles` - Vehicle CRUD
- `/api/drivers` - Driver management
- `/api/tasks` - Task CRUD

**Routing & Optimization:**
- `/api/plans` - Route plan management
- `/api/plans/:id/solve` - Trigger optimization
- `/api/solutions/:id` - Solution retrieval

**System:**
- `/health` - Health check
- `/metrics` - System metrics

### Error Handling

Centralized error handler provides consistent responses:

```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Invalid input data",
    "details": [...]
  }
}
```

## Extension Points

### Adding a Custom Solver

```typescript
class MySolver implements ISolverPlugin {
  name = 'my-solver';
  description = 'My custom algorithm';

  async solve(problem: RoutingProblem): Promise<RoutingSolution> {
    // Implementation
  }
}

solverRegistry.register(new MySolver());
```

### Adding a Custom Adapter

```typescript
class MyNotificationAdapter implements INotificationAdapter {
  async send(message: NotificationMessage): Promise<void> {
    // Send via Twilio, SendGrid, etc.
  }
}

notificationRegistry.setAdapter(new MyNotificationAdapter());
```

### Subscribing to Domain Events

```typescript
eventBus.on(DomainEventType.SOLUTION_GENERATED, async (event) => {
  const { solutionId } = event.payload;
  // Custom logic: send notifications, update external systems, etc.
});
```

## Performance Considerations

### Optimization

- Database indexes on frequently queried fields
- JSON columns for flexible metadata
- Async job processing for long-running optimizations
- Connection pooling via Prisma

### Scaling

- Stateless API design for horizontal scaling
- Separate solver workers (future)
- Caching layer (Redis, future)
- Read replicas for reporting (future)

## Security

- Input validation via Zod schemas
- Parameterized queries (Prisma ORM)
- CORS configuration
- Environment-based configuration
- Helmet middleware (future)
- API authentication (future)

## Monitoring & Observability

- Structured logging via Pino
- Custom metrics collector
- Health check endpoint
- Request/response timing
- Error tracking

## Future Architecture Enhancements

- GraphQL API layer
- WebSocket for real-time updates
- Background job queue (Bull/BullMQ)
- Multi-tenancy support
- Event sourcing for audit trail
- CQRS pattern for read-heavy operations
