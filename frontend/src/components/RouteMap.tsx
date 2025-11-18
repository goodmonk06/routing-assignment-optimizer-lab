/**
 * SVG-based route visualization component
 */

'use client';

import React, { useMemo } from 'react';
import type { RouteSolution } from '@/lib/api';

interface RouteMapProps {
  solution: RouteSolution;
}

// Colors for different vehicle routes
const VEHICLE_COLORS = [
  '#3b82f6', // blue
  '#ef4444', // red
  '#10b981', // green
  '#f59e0b', // amber
  '#8b5cf6', // purple
  '#ec4899', // pink
  '#14b8a6', // teal
];

export default function RouteMap({ solution }: RouteMapProps) {
  const { depot, tasks } = solution.context;
  const { routes } = solution.solution;

  // Calculate SVG viewport bounds
  const bounds = useMemo(() => {
    const allPoints = [
      { lat: depot.lat, lon: depot.lon },
      ...tasks.map(t => ({ lat: t.location.lat, lon: t.location.lon })),
    ];

    const lats = allPoints.map(p => p.lat);
    const lons = allPoints.map(p => p.lon);

    const minLat = Math.min(...lats);
    const maxLat = Math.max(...lats);
    const minLon = Math.min(...lons);
    const maxLon = Math.max(...lons);

    // Add 10% padding
    const latPadding = (maxLat - minLat) * 0.1;
    const lonPadding = (maxLon - minLon) * 0.1;

    return {
      minLat: minLat - latPadding,
      maxLat: maxLat + latPadding,
      minLon: minLon - lonPadding,
      maxLon: maxLon + lonPadding,
    };
  }, [depot, tasks]);

  // Convert lat/lon to SVG coordinates
  const toSVG = (lat: number, lon: number): [number, number] => {
    const width = 800;
    const height = 600;

    // Flip Y axis (SVG y increases downward, but lat increases upward)
    const x = ((lon - bounds.minLon) / (bounds.maxLon - bounds.minLon)) * width;
    const y = height - ((lat - bounds.minLat) / (bounds.maxLat - bounds.minLat)) * height;

    return [x, y];
  };

  const depotPos = toSVG(depot.lat, depot.lon);

  return (
    <div className="route-map">
      <svg width="800" height="600" viewBox="0 0 800 600" className="border border-gray-300 bg-gray-50">
        {/* Draw routes */}
        {routes.map((route, routeIdx) => {
          const color = VEHICLE_COLORS[routeIdx % VEHICLE_COLORS.length];
          const points: [number, number][] = [depotPos];

          // Add all stops
          route.stops.forEach(stop => {
            points.push(toSVG(stop.location.lat, stop.location.lon));
          });

          // Return to depot
          points.push(depotPos);

          // Draw path
          return (
            <g key={`route-${routeIdx}`}>
              <polyline
                points={points.map(p => p.join(',')).join(' ')}
                fill="none"
                stroke={color}
                strokeWidth="2"
                strokeOpacity="0.7"
                strokeDasharray="5,5"
              />

              {/* Draw stops */}
              {route.stops.map((stop, stopIdx) => {
                const [x, y] = toSVG(stop.location.lat, stop.location.lon);
                return (
                  <g key={`stop-${routeIdx}-${stopIdx}`}>
                    <circle cx={x} cy={y} r="6" fill={color} stroke="white" strokeWidth="2" />
                    <text
                      x={x}
                      y={y - 12}
                      textAnchor="middle"
                      fontSize="11"
                      fill="#374151"
                      fontWeight="600"
                    >
                      {stop.location.name}
                    </text>
                  </g>
                );
              })}
            </g>
          );
        })}

        {/* Draw depot */}
        <g>
          <rect
            x={depotPos[0] - 8}
            y={depotPos[1] - 8}
            width="16"
            height="16"
            fill="#dc2626"
            stroke="white"
            strokeWidth="2"
          />
          <text
            x={depotPos[0]}
            y={depotPos[1] - 15}
            textAnchor="middle"
            fontSize="12"
            fill="#dc2626"
            fontWeight="bold"
          >
            {depot.name}
          </text>
        </g>
      </svg>

      {/* Legend */}
      <div className="mt-4">
        <h3 className="font-semibold mb-2">Legend</h3>
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <div className="w-4 h-4 bg-red-600 border-2 border-white"></div>
            <span className="text-sm">Depot</span>
          </div>
          {routes.map((route, idx) => {
            const color = VEHICLE_COLORS[idx % VEHICLE_COLORS.length];
            return (
              <div key={idx} className="flex items-center gap-2">
                <div
                  className="w-4 h-4 rounded-full border-2 border-white"
                  style={{ backgroundColor: color }}
                ></div>
                <span className="text-sm">
                  {route.vehicleName} ({route.stops.length} stops, {route.totalDistance.toFixed(1)} km)
                </span>
              </div>
            );
          })}
        </div>
      </div>

      <style jsx>{`
        .route-map {
          font-family: system-ui, -apple-system, sans-serif;
        }
      `}</style>
    </div>
  );
}
