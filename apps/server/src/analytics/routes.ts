import type { FastifyInstance } from 'fastify';
import { getAnalyticsCollector } from './collector';
import type { AnalyticsQuery, AnalyticsTimeRange } from './types';

interface TimeRangeQuery {
  start?: string;
  end?: string;
  granularity?: 'minute' | 'hour' | 'day';
}

interface PaginationQuery {
  limit?: string;
  offset?: string;
}

interface RoomParams {
  roomId: string;
}

interface ConnectionParams {
  connectionId: string;
}

function parseTimeRange(query: TimeRangeQuery): AnalyticsTimeRange | undefined {
  if (!query.start && !query.end) return undefined;

  return {
    start: query.start ? new Date(query.start) : new Date(Date.now() - 24 * 60 * 60 * 1000),
    end: query.end ? new Date(query.end) : new Date(),
    granularity: query.granularity ?? 'minute',
  };
}

function parseQuery(
  timeQuery: TimeRangeQuery,
  paginationQuery: PaginationQuery
): AnalyticsQuery {
  return {
    timeRange: parseTimeRange(timeQuery),
    limit: paginationQuery.limit ? parseInt(paginationQuery.limit, 10) : undefined,
    offset: paginationQuery.offset ? parseInt(paginationQuery.offset, 10) : undefined,
  };
}

export function registerAnalyticsRoutes(fastify: FastifyInstance): void {
  const collector = getAnalyticsCollector();

  // Server-wide analytics
  fastify.get('/analytics', async () => {
    return collector.getServerAnalytics();
  });

  // Room analytics (all rooms)
  fastify.get<{
    Querystring: TimeRangeQuery & PaginationQuery & { roomIds?: string };
  }>('/analytics/rooms', async (request) => {
    const query = parseQuery(request.query, request.query);
    if (request.query.roomIds) {
      query.roomIds = request.query.roomIds.split(',');
    }
    return collector.getAllRoomAnalytics(query);
  });

  // Single room analytics
  fastify.get<{
    Params: RoomParams;
  }>('/analytics/rooms/:roomId', async (request, reply) => {
    const analytics = collector.getRoomAnalytics(request.params.roomId);
    if (!analytics) {
      reply.code(404);
      return { error: 'Room not found' };
    }
    return analytics;
  });

  // Room collaboration heatmap
  fastify.get<{
    Params: RoomParams;
  }>('/analytics/rooms/:roomId/heatmap', async (request, reply) => {
    const analytics = collector.getRoomAnalytics(request.params.roomId);
    if (!analytics) {
      reply.code(404);
      return { error: 'Room not found' };
    }
    const heatmap = collector.getCollaborationHeatmap(request.params.roomId);
    return {
      ...heatmap,
      userOverlap: Object.fromEntries(heatmap.userOverlap),
    };
  });

  // Connection/session analytics
  fastify.get<{
    Params: ConnectionParams;
  }>('/analytics/connections/:connectionId', async (request) => {
    return collector.getSessionAnalytics(request.params.connectionId);
  });

  // Timeseries endpoints
  fastify.get<{
    Querystring: TimeRangeQuery;
  }>('/analytics/timeseries/connections', async (request) => {
    const query = parseQuery(request.query, {});
    return collector.getConnectionTimeseries(query);
  });

  fastify.get<{
    Querystring: TimeRangeQuery;
  }>('/analytics/timeseries/messages', async (request) => {
    const query = parseQuery(request.query, {});
    return collector.getMessageTimeseries(query);
  });

  fastify.get<{
    Querystring: TimeRangeQuery;
  }>('/analytics/timeseries/latency', async (request) => {
    const query = parseQuery(request.query, {});
    return collector.getLatencyTimeseries(query);
  });

  // Recent events
  fastify.get<{
    Querystring: { limit?: string };
  }>('/analytics/events', async (request) => {
    const limit = request.query.limit ? parseInt(request.query.limit, 10) : 100;
    return collector.getRecentEvents(limit);
  });

  // Dashboard summary (combines multiple analytics)
  fastify.get('/analytics/dashboard', async () => {
    const serverAnalytics = collector.getServerAnalytics();
    const topRooms = collector.getAllRoomAnalytics({ limit: 10 });
    const recentEvents = collector.getRecentEvents(20);

    // Get last hour of timeseries
    const oneHourAgo = new Date(Date.now() - 60 * 60 * 1000);
    const timeQuery = { timeRange: { start: oneHourAgo, end: new Date(), granularity: 'minute' as const } };
    const connections = collector.getConnectionTimeseries(timeQuery);
    const messages = collector.getMessageTimeseries(timeQuery);

    return {
      server: serverAnalytics,
      topRooms,
      recentEvents,
      charts: {
        connections: connections.slice(-60), // Last hour
        messages: messages.slice(-60),
      },
    };
  });
}
