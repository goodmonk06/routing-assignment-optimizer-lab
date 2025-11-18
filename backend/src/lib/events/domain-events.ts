/**
 * Domain events system for cross-component communication
 */

import logger from '../logger';

export enum DomainEventType {
  ROUTE_PLAN_CREATED = 'route_plan.created',
  ROUTE_PLAN_UPDATED = 'route_plan.updated',
  SOLUTION_GENERATED = 'solution.generated',
  ROUTE_EXECUTION_STARTED = 'route_execution.started',
  ROUTE_EXECUTION_COMPLETED = 'route_execution.completed',
  TASK_STATUS_CHANGED = 'task.status_changed',
  DRIVER_ASSIGNED = 'driver.assigned',
  VEHICLE_ASSIGNED = 'vehicle.assigned',
}

export interface DomainEvent {
  type: DomainEventType;
  timestamp: Date;
  payload: unknown;
  metadata?: Record<string, unknown>;
}

export type EventHandler = (event: DomainEvent) => void | Promise<void>;

/**
 * Simple in-memory event bus
 */
class EventBus {
  private handlers: Map<DomainEventType, EventHandler[]> = new Map();

  /**
   * Subscribe to an event type
   */
  on(eventType: DomainEventType, handler: EventHandler): void {
    const handlers = this.handlers.get(eventType) || [];
    handlers.push(handler);
    this.handlers.set(eventType, handlers);

    logger.debug({ eventType }, 'Event handler registered');
  }

  /**
   * Unsubscribe from an event type
   */
  off(eventType: DomainEventType, handler: EventHandler): void {
    const handlers = this.handlers.get(eventType) || [];
    const index = handlers.indexOf(handler);
    if (index !== -1) {
      handlers.splice(index, 1);
      this.handlers.set(eventType, handlers);
    }
  }

  /**
   * Emit an event
   */
  async emit(event: DomainEvent): Promise<void> {
    const handlers = this.handlers.get(event.type) || [];

    logger.debug(
      { eventType: event.type, handlerCount: handlers.length },
      'Emitting domain event'
    );

    for (const handler of handlers) {
      try {
        await handler(event);
      } catch (error) {
        logger.error(
          { error, eventType: event.type },
          'Error in event handler'
        );
      }
    }
  }

  /**
   * Create and emit an event
   */
  async publish(type: DomainEventType, payload: unknown, metadata?: Record<string, unknown>): Promise<void> {
    const event: DomainEvent = {
      type,
      timestamp: new Date(),
      payload,
      metadata,
    };

    await this.emit(event);
  }
}

export const eventBus = new EventBus();

// Convenience functions for common events
export const publishRoutePlanCreated = (planId: number, planData: unknown) =>
  eventBus.publish(DomainEventType.ROUTE_PLAN_CREATED, { planId, ...planData });

export const publishSolutionGenerated = (solutionId: number, solutionData: unknown) =>
  eventBus.publish(DomainEventType.SOLUTION_GENERATED, { solutionId, ...solutionData });

export const publishTaskStatusChanged = (taskId: number, oldStatus: string, newStatus: string) =>
  eventBus.publish(DomainEventType.TASK_STATUS_CHANGED, { taskId, oldStatus, newStatus });
