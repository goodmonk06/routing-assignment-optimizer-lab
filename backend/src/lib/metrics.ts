/**
 * Metrics abstraction layer
 *
 * This provides a simple interface for recording metrics.
 * In production, this could be connected to Prometheus, DataDog, etc.
 */

import logger from './logger';

export interface MetricLabels {
  [key: string]: string | number;
}

class MetricsCollector {
  private counters: Map<string, number> = new Map();
  private gauges: Map<string, number> = new Map();
  private histograms: Map<string, number[]> = new Map();

  /**
   * Increment a counter metric
   */
  incrementCounter(name: string, value = 1, labels?: MetricLabels): void {
    const key = this.buildKey(name, labels);
    const current = this.counters.get(key) || 0;
    this.counters.set(key, current + value);

    logger.debug({ metric: name, value, labels }, 'Counter incremented');
  }

  /**
   * Set a gauge metric
   */
  setGauge(name: string, value: number, labels?: MetricLabels): void {
    const key = this.buildKey(name, labels);
    this.gauges.set(key, value);

    logger.debug({ metric: name, value, labels }, 'Gauge set');
  }

  /**
   * Record a histogram value (for latencies, sizes, etc.)
   */
  recordHistogram(name: string, value: number, labels?: MetricLabels): void {
    const key = this.buildKey(name, labels);
    const values = this.histograms.get(key) || [];
    values.push(value);
    this.histograms.set(key, values);

    logger.debug({ metric: name, value, labels }, 'Histogram recorded');
  }

  /**
   * Record timing in milliseconds
   */
  recordTiming(name: string, milliseconds: number, labels?: MetricLabels): void {
    this.recordHistogram(`${name}_duration_ms`, milliseconds, labels);
  }

  /**
   * Get all metrics (for debugging/monitoring endpoints)
   */
  getMetrics(): {
    counters: Record<string, number>;
    gauges: Record<string, number>;
    histograms: Record<string, { count: number; avg: number; min: number; max: number }>;
  } {
    const histogramStats: Record<
      string,
      { count: number; avg: number; min: number; max: number }
    > = {};

    this.histograms.forEach((values, key) => {
      if (values.length === 0) return;

      const sum = values.reduce((a, b) => a + b, 0);
      histogramStats[key] = {
        count: values.length,
        avg: sum / values.length,
        min: Math.min(...values),
        max: Math.max(...values),
      };
    });

    return {
      counters: Object.fromEntries(this.counters),
      gauges: Object.fromEntries(this.gauges),
      histograms: histogramStats,
    };
  }

  /**
   * Reset all metrics
   */
  reset(): void {
    this.counters.clear();
    this.gauges.clear();
    this.histograms.clear();
  }

  private buildKey(name: string, labels?: MetricLabels): string {
    if (!labels) return name;

    const labelStr = Object.entries(labels)
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([k, v]) => `${k}:${v}`)
      .join(',');

    return `${name}{${labelStr}}`;
  }
}

export const metrics = new MetricsCollector();
export default metrics;
