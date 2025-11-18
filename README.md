# 🚗 Routing Assignment Optimizer Lab

[![Phase 3](https://img.shields.io/badge/Phase-3%20Complete-brightgreen)](docs/PHASE3_OVERVIEW.md)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.3-blue)](https://www.typescriptlang.org/)
[![Tests](https://img.shields.io/badge/Tests-Passing-success)](backend/src)

A production-ready Vehicle Routing Problem (VRP) optimizer and visualization platform. This project demonstrates enterprise-grade routing and assignment optimization for logistics, delivery services, home healthcare, and field service operations.

> **Phase 2 & 3 Complete**: This repository has been enhanced with comprehensive domain modeling, plugin architecture, adapter system, full CRUD operations, CLI tools, extensive testing, and production-ready infrastructure.

## 📋 Overview

This lab provides a complete routing optimization ecosystem:

### Core Features
- **Advanced Domain Model** with 12+ entities (drivers, service areas, route execution tracking, constraints, cost profiles)
- **Pluggable Solver Architecture** supporting multiple VRP algorithms
- **Backend API** (Fastify + TypeScript) with comprehensive validation and error handling
- **Database** (PostgreSQL + Prisma) with rich relational model
- **Frontend UI** (Next.js) with SVG-based route visualization
- **Adapter System** for notifications, geocoding, and metrics
- **Event-Driven Architecture** with domain events
- **CLI Tools** for route solving and system management
- **Comprehensive Testing** with Vitest
- **Production Infrastructure** with Docker, logging, and monitoring

## 🏗️ Architecture

```
routing-assignment-optimizer-lab/
├── backend/                 # Fastify API server
│   ├── src/
│   │   ├── routes/          # API endpoints
│   │   ├── solver/          # VRP solver logic
│   │   ├── db.ts            # Prisma client
│   │   ├── index.ts         # Server entry point
│   │   └── seed.ts          # Database seeding
│   └── prisma/
│       └── schema.prisma    # Database schema
├── frontend/                # Next.js UI
│   └── src/
│       ├── app/             # Pages
│       ├── components/      # React components
│       └── lib/             # API client
└── docker-compose.yml       # PostgreSQL container
```

## 📊 Domain Model

### Core Entities

1. **Location**: Physical points with address, coordinates, and service area assignment
2. **Vehicle**: Fleet units with type, capacity, costs, and availability windows
3. **Driver**: Operators with skills, licenses, and hour limits
4. **Task**: Jobs with type, priority, status, service duration, and skill requirements
5. **ServiceArea**: Geographic territories for zone-based routing

### Routing Entities

6. **RoutePlan**: Input configurations with status tracking and template support
7. **RouteSolution**: Solver outputs with algorithm tracking and quality scoring
8. **OptimizationJob**: Async job tracking for long-running optimizations
9. **RouteTemplate**: Reusable patterns for recurring scenarios

### Execution Entities

10. **RouteExecution**: Actual route tracking with driver assignment and deviation monitoring
11. **RouteExecutionStop**: Individual stop tracking with arrival/departure times
12. **DriverAssignment**: Vehicle-driver relationships with date ranges

### Configuration

13. **RouteConstraint**: Flexible constraint modeling (time windows, capacity, skills, etc.)
14. **CostProfile**: Cost modeling for fuel, labor, penalties, and optimization

See [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) for detailed relationships and data flow.

### Relationships

```
Location 1 ---> N Task
RoutePlan 1 ---> N RouteSolution
```

## 🔧 Setup

### Prerequisites

- Node.js >= 18
- Docker & Docker Compose (for PostgreSQL)

### Installation

1. **Clone and install dependencies:**

```bash
npm install
```

2. **Start PostgreSQL:**

```bash
docker-compose up -d
```

3. **Set up the database:**

```bash
npm run db:setup
```

This will:
- Generate Prisma client
- Run migrations
- Create tables

4. **Seed sample data:**

```bash
npm run db:seed
```

This creates:
- 1 depot location
- 10 customer locations
- 3 vehicles
- 10 tasks
- 1 sample route plan

5. **Start development servers:**

```bash
npm run dev
```

This starts:
- Backend API at http://localhost:3001
- Frontend UI at http://localhost:3000

## 🚀 Usage

### Quick Start (Vertical Slice)

1. Visit http://localhost:3000
2. Select "Daily Delivery Route - Sample" from the dropdown
3. Click "Run Solver"
4. View the optimized routes on the map visualization

### API Endpoints

#### Resources

```http
GET    /api/locations       # List all locations
POST   /api/locations       # Create location
GET    /api/locations/:id   # Get location details

GET    /api/vehicles        # List all vehicles
POST   /api/vehicles        # Create vehicle
GET    /api/vehicles/:id    # Get vehicle details

GET    /api/tasks           # List all tasks
POST   /api/tasks           # Create task
GET    /api/tasks/:id       # Get task details
```

#### Route Planning

```http
GET    /api/plans           # List all route plans
POST   /api/plans           # Create a new route plan
GET    /api/plans/:id       # Get plan details
POST   /api/plans/:id/solve # Run solver for a plan

GET    /api/solutions       # List all solutions
GET    /api/solutions/:id   # Get solution details with context
```

### Example: Create and Solve a Route Plan

```bash
# 1. Create a route plan
curl -X POST http://localhost:3001/api/plans \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Morning Deliveries",
    "vehicleIds": [1, 2],
    "taskIds": [1, 2, 3, 4, 5],
    "depotLocationId": 1
  }'

# 2. Run the solver (replace :id with plan ID from step 1)
curl -X POST http://localhost:3001/api/plans/1/solve

# 3. View the solution (replace :id with solution ID from step 2)
curl http://localhost:3001/api/solutions/1
```

## 📐 JSON Schemas

### RoutePlan.paramsJson

```json
{
  "vehicleIds": [1, 2, 3],
  "taskIds": [1, 2, 3, 4, 5, 6, 7, 8, 9, 10],
  "depotLocationId": 1
}
```

### RouteSolution.solutionJson

```json
{
  "routes": [
    {
      "vehicleId": 1,
      "vehicleName": "Van Alpha",
      "stops": [
        {
          "taskId": 1,
          "locationId": 2,
          "location": {
            "id": 2,
            "name": "Customer A",
            "lat": 35.6850,
            "lon": 139.7520
          },
          "demand": 25
        }
      ],
      "totalDemand": 85,
      "totalDistance": 12.5
    }
  ],
  "unassignedTasks": [],
  "metrics": {
    "totalDistance": 45.8,
    "totalTime": 1.145,
    "vehiclesUsed": 2,
    "tasksAssigned": 10,
    "tasksUnassigned": 0
  }
}
```

### Task.timeWindowJson

```json
{
  "start": "09:00",
  "end": "17:00"
}
```

## 🧮 Solver Algorithm

The current implementation uses a **nearest-neighbor heuristic**:

1. For each vehicle (in order):
   - Start at depot
   - Find nearest unassigned task that fits remaining capacity
   - Add task to route
   - Repeat until no more tasks fit
2. Calculate total distance including return to depot
3. Return solution with routes and metrics

### Future Improvements

- **Clarke-Wright savings algorithm**: Better route quality
- **2-opt optimization**: Local search improvement
- **Time windows**: Enforce arrival time constraints
- **Multiple depots**: Support distributed operations
- **Real-time routing**: Dynamic task insertion

## 🏥 Use Cases

### 1. Home-Visit Care Routing

Model nurses/caregivers visiting patients:

```typescript
// Location = Patient home
// Vehicle = Caregiver (capacity = hours available)
// Task = Visit (demand = visit duration in hours)
// Time window = Patient availability

{
  "location": "Patient Home A",
  "demand": 1.5,  // 1.5 hour visit
  "timeWindowJson": {
    "start": "10:00",
    "end": "14:00"
  },
  "metaJson": {
    "patientId": "P123",
    "visitType": "nursing",
    "notes": "Weekly checkup"
  }
}
```

### 2. Welfare Facility Routes

Model transportation for welfare facilities:

```typescript
// Location = Client pickup/dropoff points
// Vehicle = Van/bus (capacity = number of seats)
// Task = Pickup (demand = number of passengers)
// Time window = Facility operating hours

{
  "location": "Community Center",
  "demand": 3,  // 3 passengers
  "timeWindowJson": {
    "start": "08:00",
    "end": "09:00"
  },
  "metaJson": {
    "facilityId": "F456",
    "serviceType": "daycare",
    "wheelchairAccessible": true
  }
}
```

### 3. Delivery Services

Model package delivery:

```typescript
// Location = Delivery address
// Vehicle = Delivery van (capacity = package volume/weight)
// Task = Delivery (demand = package size)
// Time window = Delivery window

{
  "location": "123 Main St",
  "demand": 15,  // 15 kg package
  "timeWindowJson": {
    "start": "14:00",
    "end": "18:00"
  },
  "metaJson": {
    "orderId": "ORD789",
    "priority": "standard",
    "signature": true
  }
}
```

## 🧪 Testing

### Manual Testing

```bash
# Test health endpoint
curl http://localhost:3001/health

# List all resources
curl http://localhost:3001/api/locations
curl http://localhost:3001/api/vehicles
curl http://localhost:3001/api/tasks

# Create a plan and solve it
curl -X POST http://localhost:3001/api/plans \
  -H "Content-Type: application/json" \
  -d '{"name":"Test Plan","vehicleIds":[1],"taskIds":[1,2,3],"depotLocationId":1}'

curl -X POST http://localhost:3001/api/plans/1/solve
```

## 🛠️ Development

### Database Commands

```bash
# Reset database and reseed
npm run db:reset

# Open Prisma Studio (database GUI)
npm run db:studio -w backend

# Create a new migration
cd backend && npx prisma migrate dev --name description
```

### Project Scripts

```bash
# Development
npm run dev              # Start both backend and frontend

# Backend only
npm run dev -w backend   # Start backend server
npm run build -w backend # Build backend

# Frontend only
npm run dev -w frontend  # Start frontend dev server
npm run build -w frontend # Build frontend for production

# Database
npm run db:setup         # Setup database
npm run db:seed          # Seed data
npm run db:reset         # Reset and reseed
```

## 🌐 Environment Variables

Create a `.env` file in the `backend` directory:

```env
DATABASE_URL="postgresql://routing:routing123@localhost:5432/routing_optimizer"
BACKEND_PORT=3001
BACKEND_HOST=0.0.0.0
```

Create a `.env.local` file in the `frontend` directory:

```env
NEXT_PUBLIC_API_URL=http://localhost:3001
```

## 📦 Tech Stack

- **Backend**: Node.js, Fastify, TypeScript, Prisma
- **Database**: PostgreSQL
- **Frontend**: Next.js, React, TypeScript
- **Visualization**: SVG
- **Solver**: Custom nearest-neighbor heuristic

## 🤝 Contributing

This is a lab/demonstration project. Feel free to:
- Improve the solver algorithm
- Add more sophisticated visualizations
- Implement time window constraints
- Add more realistic distance calculations (road networks)
- Extend the domain model for specific use cases

## 📄 License

MIT

## 🔗 Resources

- [Vehicle Routing Problem (Wikipedia)](https://en.wikipedia.org/wiki/Vehicle_routing_problem)
- [Prisma Documentation](https://www.prisma.io/docs)
- [Fastify Documentation](https://www.fastify.io/)
- [Next.js Documentation](https://nextjs.org/docs)

---

Built with ❤️ for learning and experimentation.
