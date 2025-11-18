/**
 * Main page - Solution viewer and solver interface
 */

'use client';

import React, { useEffect, useState } from 'react';
import { api, type RouteSolution, type RoutePlan } from '@/lib/api';
import RouteMap from '@/components/RouteMap';

export default function Home() {
  const [plans, setPlans] = useState<RoutePlan[]>([]);
  const [selectedPlanId, setSelectedPlanId] = useState<number | null>(null);
  const [solution, setSolution] = useState<RouteSolution | null>(null);
  const [loading, setLoading] = useState(false);
  const [solving, setSolving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Load plans on mount
  useEffect(() => {
    loadPlans();
  }, []);

  const loadPlans = async () => {
    try {
      setLoading(true);
      const data = await api.getPlans();
      setPlans(data);

      // Auto-select first plan with a solution
      const planWithSolution = data.find((p: any) => p.solutions && p.solutions.length > 0);
      if (planWithSolution) {
        setSelectedPlanId(planWithSolution.id);
        await loadLatestSolution(planWithSolution.id);
      } else if (data.length > 0) {
        setSelectedPlanId(data[0].id);
      }
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const loadLatestSolution = async (planId: number) => {
    try {
      const planData = await api.getPlan(planId);
      if (planData.solutions && planData.solutions.length > 0) {
        const latestSolution = planData.solutions[0];
        const fullSolution = await api.getSolution(latestSolution.id);
        setSolution(fullSolution);
      }
    } catch (err: any) {
      console.error('Error loading solution:', err);
    }
  };

  const handleSolve = async () => {
    if (!selectedPlanId) return;

    try {
      setSolving(true);
      setError(null);
      const newSolution = await api.solvePlan(selectedPlanId);
      const fullSolution = await api.getSolution(newSolution.id);
      setSolution(fullSolution);
    } catch (err: any) {
      setError(`Solver error: ${err.message}`);
    } finally {
      setSolving(false);
    }
  };

  const handlePlanChange = async (planId: number) => {
    setSelectedPlanId(planId);
    setSolution(null);
    await loadLatestSolution(planId);
  };

  if (loading) {
    return (
      <div className="container">
        <div className="card">
          <p>Loading...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="container">
      <h1 style={{ fontSize: '2rem', fontWeight: 'bold', marginBottom: '1rem' }}>
        🚗 Routing Assignment Optimizer Lab
      </h1>
      <p className="text-gray-600 mb-6">
        Vehicle Routing Problem (VRP) solver with visualization
      </p>

      {error && (
        <div
          className="card mb-4"
          style={{ background: '#fee2e2', borderColor: '#fca5a5', color: '#991b1b' }}
        >
          <strong>Error:</strong> {error}
        </div>
      )}

      <div className="card mb-6">
        <h2 style={{ fontSize: '1.25rem', fontWeight: '600', marginBottom: '1rem' }}>
          Route Plan
        </h2>

        {plans.length === 0 ? (
          <div>
            <p className="text-gray-600 mb-4">
              No route plans found. Run the seed script to create sample data:
            </p>
            <code
              style={{
                background: '#f3f4f6',
                padding: '0.5rem',
                borderRadius: '0.25rem',
                display: 'block',
              }}
            >
              npm run db:seed -w backend
            </code>
          </div>
        ) : (
          <>
            <div className="flex gap-4 mb-4">
              <select
                value={selectedPlanId || ''}
                onChange={e => handlePlanChange(parseInt(e.target.value))}
                style={{
                  padding: '0.5rem',
                  borderRadius: '0.375rem',
                  border: '1px solid #d1d5db',
                  flex: 1,
                }}
              >
                <option value="">Select a plan...</option>
                {plans.map(plan => (
                  <option key={plan.id} value={plan.id}>
                    {plan.name} (ID: {plan.id})
                  </option>
                ))}
              </select>

              <button
                className="primary"
                onClick={handleSolve}
                disabled={!selectedPlanId || solving}
              >
                {solving ? 'Solving...' : 'Run Solver'}
              </button>
            </div>

            {selectedPlanId && (
              <div className="text-sm text-gray-600">
                <p>
                  <strong>Vehicles:</strong>{' '}
                  {plans
                    .find(p => p.id === selectedPlanId)
                    ?.paramsJson.vehicleIds.join(', ')}
                </p>
                <p>
                  <strong>Tasks:</strong>{' '}
                  {plans
                    .find(p => p.id === selectedPlanId)
                    ?.paramsJson.taskIds.join(', ')}
                </p>
              </div>
            )}
          </>
        )}
      </div>

      {solution && (
        <>
          <div className="card mb-6">
            <h2 style={{ fontSize: '1.25rem', fontWeight: '600', marginBottom: '1rem' }}>
              Solution Metrics
            </h2>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1rem' }}>
              <div>
                <p className="text-sm text-gray-600">Total Distance</p>
                <p style={{ fontSize: '1.5rem', fontWeight: '600' }}>
                  {solution.solution.metrics.totalDistance.toFixed(2)} km
                </p>
              </div>
              <div>
                <p className="text-sm text-gray-600">Estimated Time</p>
                <p style={{ fontSize: '1.5rem', fontWeight: '600' }}>
                  {solution.solution.metrics.totalTime.toFixed(1)} hrs
                </p>
              </div>
              <div>
                <p className="text-sm text-gray-600">Vehicles Used</p>
                <p style={{ fontSize: '1.5rem', fontWeight: '600' }}>
                  {solution.solution.metrics.vehiclesUsed}
                </p>
              </div>
              <div>
                <p className="text-sm text-gray-600">Tasks Assigned</p>
                <p style={{ fontSize: '1.5rem', fontWeight: '600' }}>
                  {solution.solution.metrics.tasksAssigned} / {solution.context.tasks.length}
                </p>
              </div>
            </div>
          </div>

          <div className="card">
            <h2 style={{ fontSize: '1.25rem', fontWeight: '600', marginBottom: '1rem' }}>
              Route Visualization
            </h2>
            <RouteMap solution={solution} />
          </div>
        </>
      )}
    </div>
  );
}
