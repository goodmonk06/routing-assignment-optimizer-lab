import { describe, it, expect, beforeEach } from 'vitest';
import { MetricsCollector } from './metrics';

describe('MetricsCollector', () => {
  let metrics: MetricsCollector;

  beforeEach(() => {
    metrics = new MetricsCollector();
  });

  describe('incrementCounter', () => {
    it('should increment counter from zero', () => {
      metrics.incrementCounter('test_counter');
      const result = metrics.getMetrics();
      expect(result.counters['test_counter']).toBe(1);
    });

    it('should increment counter by custom value', () => {
      metrics.incrementCounter('test_counter', 5);
      const result = metrics.getMetrics();
      expect(result.counters['test_counter']).toBe(5);
    });

    it('should accumulate counter increments', () => {
      metrics.incrementCounter('test_counter', 3);
      metrics.incrementCounter('test_counter', 2);
      const result = metrics.getMetrics();
      expect(result.counters['test_counter']).toBe(5);
    });

    it('should handle labeled counters separately', () => {
      metrics.incrementCounter('http_requests', 1, { method: 'GET' });
      metrics.incrementCounter('http_requests', 1, { method: 'POST' });
      const result = metrics.getMetrics();

      expect(result.counters['http_requests{method:GET}']).toBe(1);
      expect(result.counters['http_requests{method:POST}']).toBe(1);
    });
  });

  describe('setGauge', () => {
    it('should set gauge value', () => {
      metrics.setGauge('temperature', 25.5);
      const result = metrics.getMetrics();
      expect(result.gauges['temperature']).toBe(25.5);
    });

    it('should overwrite previous gauge value', () => {
      metrics.setGauge('temperature', 20);
      metrics.setGauge('temperature', 30);
      const result = metrics.getMetrics();
      expect(result.gauges['temperature']).toBe(30);
    });
  });

  describe('recordHistogram', () => {
    it('should record histogram values', () => {
      metrics.recordHistogram('response_time', 100);
      metrics.recordHistogram('response_time', 200);
      metrics.recordHistogram('response_time', 150);

      const result = metrics.getMetrics();
      expect(result.histograms['response_time'].count).toBe(3);
      expect(result.histograms['response_time'].avg).toBe(150);
      expect(result.histograms['response_time'].min).toBe(100);
      expect(result.histograms['response_time'].max).toBe(200);
    });
  });

  describe('recordTiming', () => {
    it('should record timing as histogram', () => {
      metrics.recordTiming('api_call', 250);
      const result = metrics.getMetrics();
      expect(result.histograms['api_call_duration_ms'].count).toBe(1);
      expect(result.histograms['api_call_duration_ms'].avg).toBe(250);
    });
  });

  describe('reset', () => {
    it('should clear all metrics', () => {
      metrics.incrementCounter('test_counter');
      metrics.setGauge('test_gauge', 100);
      metrics.recordHistogram('test_histogram', 50);

      metrics.reset();

      const result = metrics.getMetrics();
      expect(Object.keys(result.counters)).toHaveLength(0);
      expect(Object.keys(result.gauges)).toHaveLength(0);
      expect(Object.keys(result.histograms)).toHaveLength(0);
    });
  });
});
