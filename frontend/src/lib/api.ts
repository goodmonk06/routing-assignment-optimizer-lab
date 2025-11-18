/**
 * API client for backend
 */

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001';

export interface Location {
  id: number;
  name: string;
  lat: number;
  lon: number;
  metaJson?: any;
}

export interface Vehicle {
  id: number;
  name: string;
  capacity: number;
  metaJson?: any;
}

export interface Task {
  id: number;
  locationId: number;
  location: Location;
  demand: number;
  timeWindowJson?: any;
  metaJson?: any;
}

export interface RoutePlan {
  id: number;
  name: string;
  paramsJson: {
    vehicleIds: number[];
    taskIds: number[];
    depotLocationId: number;
  };
  createdAt: string;
}

export interface RouteStop {
  taskId: number;
  locationId: number;
  location: Location;
  demand: number;
}

export interface VehicleRoute {
  vehicleId: number;
  vehicleName: string;
  stops: RouteStop[];
  totalDemand: number;
  totalDistance: number;
}

export interface RouteSolution {
  id: number;
  planId: number;
  planName: string;
  createdAt: string;
  solution: {
    routes: VehicleRoute[];
    unassignedTasks: number[];
    metrics: {
      totalDistance: number;
      totalTime: number;
      vehiclesUsed: number;
      tasksAssigned: number;
      tasksUnassigned: number;
    };
  };
  context: {
    depot: Location;
    vehicles: Vehicle[];
    tasks: Task[];
  };
}

async function fetchAPI(path: string, options?: RequestInit) {
  const url = `${API_URL}${path}`;
  const response = await fetch(url, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...options?.headers,
    },
  });

  if (!response.ok) {
    const error = await response.json().catch(() => ({ error: 'Unknown error' }));
    throw new Error(error.error || `API error: ${response.status}`);
  }

  return response.json();
}

export const api = {
  // Plans
  getPlans: () => fetchAPI('/api/plans'),
  getPlan: (id: number) => fetchAPI(`/api/plans/${id}`),
  createPlan: (data: {
    name: string;
    vehicleIds: number[];
    taskIds: number[];
    depotLocationId: number;
  }) =>
    fetchAPI('/api/plans', {
      method: 'POST',
      body: JSON.stringify(data),
    }),
  solvePlan: (id: number) =>
    fetchAPI(`/api/plans/${id}/solve`, {
      method: 'POST',
    }),

  // Solutions
  getSolutions: () => fetchAPI('/api/solutions'),
  getSolution: (id: number): Promise<RouteSolution> => fetchAPI(`/api/solutions/${id}`),

  // Resources
  getLocations: (): Promise<Location[]> => fetchAPI('/api/locations'),
  getVehicles: (): Promise<Vehicle[]> => fetchAPI('/api/vehicles'),
  getTasks: (): Promise<Task[]> => fetchAPI('/api/tasks'),
};
