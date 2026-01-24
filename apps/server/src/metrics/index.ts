import type { FastifyInstance } from 'fastify';

export interface MetricsRegistry {
  connections: Counter;
  rooms: Gauge;
  messagesReceived: Counter;
  messagesSent: Counter;
  errors: Counter;
  syncOperations: Counter;
  latency: Histogram;
}

interface Counter {
  inc(labels?: Record<string, string>, value?: number): void;
  get(): number;
}

interface Gauge {
  set(value: number): void;
  inc(value?: number): void;
  dec(value?: number): void;
  get(): number;
}

interface Histogram {
  observe(value: number, labels?: Record<string, string>): void;
  get(): HistogramValue;
}

interface HistogramValue {
  count: number;
  sum: number;
  buckets: Map<number, number>;
}

/**
 * Simple in-memory metrics implementation.
 * In production, use prom-client for Prometheus integration.
 */
export class SimpleMetrics implements MetricsRegistry {
  connections: Counter;
  rooms: Gauge;
  messagesReceived: Counter;
  messagesSent: Counter;
  errors: Counter;
  syncOperations: Counter;
  latency: Histogram;

  constructor() {
    this.connections = createCounter('presence_connections_total');
    this.rooms = createGauge('presence_rooms_active');
    this.messagesReceived = createCounter('presence_messages_received_total');
    this.messagesSent = createCounter('presence_messages_sent_total');
    this.errors = createCounter('presence_errors_total');
    this.syncOperations = createCounter('presence_sync_operations_total');
    this.latency = createHistogram('presence_message_latency_seconds', [
      0.001, 0.005, 0.01, 0.025, 0.05, 0.1, 0.25, 0.5, 1,
    ]);
  }

  toPrometheus(): string {
    const lines: string[] = [];

    lines.push(
      `# HELP presence_connections_total Total number of WebSocket connections`,
      `# TYPE presence_connections_total counter`,
      `presence_connections_total ${this.connections.get()}`
    );

    lines.push(
      `# HELP presence_rooms_active Number of active rooms`,
      `# TYPE presence_rooms_active gauge`,
      `presence_rooms_active ${this.rooms.get()}`
    );

    lines.push(
      `# HELP presence_messages_received_total Total messages received`,
      `# TYPE presence_messages_received_total counter`,
      `presence_messages_received_total ${this.messagesReceived.get()}`
    );

    lines.push(
      `# HELP presence_messages_sent_total Total messages sent`,
      `# TYPE presence_messages_sent_total counter`,
      `presence_messages_sent_total ${this.messagesSent.get()}`
    );

    lines.push(
      `# HELP presence_errors_total Total errors`,
      `# TYPE presence_errors_total counter`,
      `presence_errors_total ${this.errors.get()}`
    );

    lines.push(
      `# HELP presence_sync_operations_total Total sync operations`,
      `# TYPE presence_sync_operations_total counter`,
      `presence_sync_operations_total ${this.syncOperations.get()}`
    );

    const latencyData = this.latency.get();
    lines.push(
      `# HELP presence_message_latency_seconds Message processing latency`,
      `# TYPE presence_message_latency_seconds histogram`
    );
    for (const [bucket, count] of latencyData.buckets) {
      lines.push(`presence_message_latency_seconds_bucket{le="${bucket}"} ${count}`);
    }
    lines.push(
      `presence_message_latency_seconds_bucket{le="+Inf"} ${latencyData.count}`,
      `presence_message_latency_seconds_sum ${latencyData.sum}`,
      `presence_message_latency_seconds_count ${latencyData.count}`
    );

    return lines.join('\n');
  }

  reset(): void {
    this.connections = createCounter('presence_connections_total');
    this.rooms = createGauge('presence_rooms_active');
    this.messagesReceived = createCounter('presence_messages_received_total');
    this.messagesSent = createCounter('presence_messages_sent_total');
    this.errors = createCounter('presence_errors_total');
    this.syncOperations = createCounter('presence_sync_operations_total');
    this.latency = createHistogram('presence_message_latency_seconds', [
      0.001, 0.005, 0.01, 0.025, 0.05, 0.1, 0.25, 0.5, 1,
    ]);
  }
}

function createCounter(_name: string): Counter {
  let value = 0;
  return {
    inc(_labels?: Record<string, string>, amount: number = 1) {
      value += amount;
    },
    get() {
      return value;
    },
  };
}

function createGauge(_name: string): Gauge {
  let value = 0;
  return {
    set(v: number) {
      value = v;
    },
    inc(amount: number = 1) {
      value += amount;
    },
    dec(amount: number = 1) {
      value -= amount;
    },
    get() {
      return value;
    },
  };
}

function createHistogram(_name: string, buckets: number[]): Histogram {
  let count = 0;
  let sum = 0;
  const bucketCounts = new Map<number, number>();

  for (const bucket of buckets) {
    bucketCounts.set(bucket, 0);
  }

  return {
    observe(value: number) {
      count++;
      sum += value;
      for (const bucket of buckets) {
        if (value <= bucket) {
          bucketCounts.set(bucket, (bucketCounts.get(bucket) ?? 0) + 1);
        }
      }
    },
    get() {
      return { count, sum, buckets: bucketCounts };
    },
  };
}

let globalMetrics: SimpleMetrics | null = null;

export function getMetrics(): SimpleMetrics {
  if (!globalMetrics) {
    globalMetrics = new SimpleMetrics();
  }
  return globalMetrics;
}

export function registerMetricsRoutes(fastify: FastifyInstance): void {
  const metrics = getMetrics();

  fastify.get('/metrics', async (_request, reply) => {
    reply.header('Content-Type', 'text/plain; version=0.0.4');
    return metrics.toPrometheus();
  });
}
