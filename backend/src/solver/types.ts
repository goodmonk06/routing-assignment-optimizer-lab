/**
 * Types for the VRP solver
 */

export interface LocationPoint {
  id: number;
  lat: number;
  lon: number;
  name: string;
}

export interface VehicleInfo {
  id: number;
  name: string;
  capacity: number;
}

export interface TaskInfo {
  id: number;
  locationId: number;
  location: LocationPoint;
  demand: number;
  timeWindow?: {
    start?: string;
    end?: string;
  };
}

export interface DepotInfo {
  locationId: number;
  location: LocationPoint;
}

export interface RouteStop {
  taskId: number;
  locationId: number;
  location: LocationPoint;
  arrivalTime?: string;
  demand: number;
}

export interface VehicleRoute {
  vehicleId: number;
  vehicleName: string;
  stops: RouteStop[];
  totalDemand: number;
  totalDistance: number;
}

export interface RoutingSolution {
  routes: VehicleRoute[];
  unassignedTasks: number[];
  metrics: {
    totalDistance: number;
    totalTime: number;
    vehiclesUsed: number;
    tasksAssigned: number;
    tasksUnassigned: number;
  };
}

export interface RoutingProblem {
  depot: DepotInfo;
  vehicles: VehicleInfo[];
  tasks: TaskInfo[];
}
