import { describe, it, expect, beforeEach } from 'vitest';
import { SimpleMetrics } from '../src/metrics';

describe('SimpleMetrics', () => {
  let metrics: SimpleMetrics;

  beforeEach(() => {
    metrics = new SimpleMetrics();
  });

  describe('connections counter', () => {
    it('should start at 0', () => {
      expect(metrics.connections.get()).toBe(0);
    });

    it('should increment', () => {
      metrics.connections.inc();
      expect(metrics.connections.get()).toBe(1);
    });

    it('should increment by specific amount', () => {
      metrics.connections.inc(undefined, 5);
      expect(metrics.connections.get()).toBe(5);
    });
  });

  describe('rooms gauge', () => {
    it('should start at 0', () => {
      expect(metrics.rooms.get()).toBe(0);
    });

    it('should set value', () => {
      metrics.rooms.set(10);
      expect(metrics.rooms.get()).toBe(10);
    });

    it('should increment', () => {
      metrics.rooms.set(5);
      metrics.rooms.inc();
      expect(metrics.rooms.get()).toBe(6);
    });

    it('should decrement', () => {
      metrics.rooms.set(5);
      metrics.rooms.dec();
      expect(metrics.rooms.get()).toBe(4);
    });

    it('should increment by specific amount', () => {
      metrics.rooms.set(5);
      metrics.rooms.inc(3);
      expect(metrics.rooms.get()).toBe(8);
    });

    it('should decrement by specific amount', () => {
      metrics.rooms.set(5);
      metrics.rooms.dec(2);
      expect(metrics.rooms.get()).toBe(3);
    });
  });

  describe('latency histogram', () => {
    it('should start with 0 count', () => {
      const data = metrics.latency.get();
      expect(data.count).toBe(0);
      expect(data.sum).toBe(0);
    });

    it('should observe values', () => {
      metrics.latency.observe(0.05);
      metrics.latency.observe(0.1);
      metrics.latency.observe(0.2);

      const data = metrics.latency.get();
      expect(data.count).toBe(3);
      expect(data.sum).toBeCloseTo(0.35);
    });

    it('should distribute into buckets', () => {
      metrics.latency.observe(0.001);
      metrics.latency.observe(0.01);
      metrics.latency.observe(0.1);
      metrics.latency.observe(0.5);

      const data = metrics.latency.get();

      // 0.001 falls into 0.001 bucket
      expect(data.buckets.get(0.001)).toBe(1);
      // 0.01 falls into 0.01 bucket (and 0.001)
      expect(data.buckets.get(0.01)).toBe(2);
      // 0.1 falls into 0.1 bucket (and all smaller)
      expect(data.buckets.get(0.1)).toBe(3);
      // 0.5 falls into 0.5 bucket (and all smaller)
      expect(data.buckets.get(0.5)).toBe(4);
    });
  });

  describe('toPrometheus', () => {
    it('should generate Prometheus format output', () => {
      metrics.connections.inc();
      metrics.rooms.set(5);
      metrics.messagesReceived.inc(undefined, 100);
      metrics.messagesSent.inc(undefined, 200);
      metrics.errors.inc(undefined, 2);
      metrics.syncOperations.inc(undefined, 50);
      metrics.latency.observe(0.05);

      const output = metrics.toPrometheus();

      expect(output).toContain('presence_connections_total 1');
      expect(output).toContain('presence_rooms_active 5');
      expect(output).toContain('presence_messages_received_total 100');
      expect(output).toContain('presence_messages_sent_total 200');
      expect(output).toContain('presence_errors_total 2');
      expect(output).toContain('presence_sync_operations_total 50');
      expect(output).toContain('presence_message_latency_seconds_count 1');
      expect(output).toContain('# TYPE presence_connections_total counter');
      expect(output).toContain('# TYPE presence_rooms_active gauge');
      expect(output).toContain('# TYPE presence_message_latency_seconds histogram');
    });
  });

  describe('reset', () => {
    it('should reset all metrics', () => {
      metrics.connections.inc(undefined, 10);
      metrics.rooms.set(5);
      metrics.messagesReceived.inc(undefined, 100);
      metrics.latency.observe(0.05);

      metrics.reset();

      expect(metrics.connections.get()).toBe(0);
      expect(metrics.rooms.get()).toBe(0);
      expect(metrics.messagesReceived.get()).toBe(0);
      expect(metrics.latency.get().count).toBe(0);
    });
  });
});
