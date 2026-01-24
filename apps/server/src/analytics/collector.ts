import type {
  AnalyticsEvent,
  AnalyticsEventType,
  RoomAnalytics,
  UserSessionAnalytics,
  ServerAnalytics,
  TimeseriesDataPoint,
  AnalyticsQuery,
  CollaborationHeatmap,
} from './types';

const MAX_EVENTS_IN_MEMORY = 10000;
const MAX_SESSIONS_IN_MEMORY = 1000;
const MAX_TIMESERIES_POINTS = 1440; // 24 hours at minute granularity

export class AnalyticsCollector {
  private serverStartedAt: Date;
  private events: AnalyticsEvent[] = [];
  private roomStats: Map<string, RoomAnalytics> = new Map();
  private activeSessions: Map<string, UserSessionAnalytics> = new Map();
  private completedSessions: UserSessionAnalytics[] = [];

  // Timeseries data
  private connectionTimeseries: TimeseriesDataPoint[] = [];
  private messageTimeseries: TimeseriesDataPoint[] = [];
  private latencyTimeseries: TimeseriesDataPoint[] = [];

  // Aggregate counters
  private totalConnections = 0;
  private totalMessages = 0;
  private totalErrors = 0;
  private peakConnections = 0;
  private peakRooms = 0;
  private latencySum = 0;
  private latencyCount = 0;
  private latencyValues: number[] = [];

  // Rate tracking
  private messageCountLastMinute = 0;
  private lastMinuteTimestamp = Date.now();

  constructor() {
    this.serverStartedAt = new Date();
    this.startPeriodicAggregation();
  }

  private startPeriodicAggregation(): void {
    // Aggregate stats every minute
    setInterval(() => {
      this.aggregateMinuteStats();
    }, 60000);

    // Clean up old data every hour
    setInterval(() => {
      this.cleanupOldData();
    }, 3600000);
  }

  private aggregateMinuteStats(): void {
    const now = new Date();

    // Record connection count
    this.connectionTimeseries.push({
      timestamp: now,
      value: this.activeSessions.size,
    });

    // Record message rate
    const elapsed = (Date.now() - this.lastMinuteTimestamp) / 1000;
    const messagesPerSecond = this.messageCountLastMinute / Math.max(elapsed, 1);
    this.messageTimeseries.push({
      timestamp: now,
      value: messagesPerSecond,
    });
    this.messageCountLastMinute = 0;
    this.lastMinuteTimestamp = Date.now();

    // Record average latency
    if (this.latencyValues.length > 0) {
      const avgLatency =
        this.latencyValues.reduce((a, b) => a + b, 0) / this.latencyValues.length;
      this.latencyTimeseries.push({
        timestamp: now,
        value: avgLatency,
      });
      this.latencyValues = [];
    }

    // Trim timeseries
    if (this.connectionTimeseries.length > MAX_TIMESERIES_POINTS) {
      this.connectionTimeseries = this.connectionTimeseries.slice(-MAX_TIMESERIES_POINTS);
    }
    if (this.messageTimeseries.length > MAX_TIMESERIES_POINTS) {
      this.messageTimeseries = this.messageTimeseries.slice(-MAX_TIMESERIES_POINTS);
    }
    if (this.latencyTimeseries.length > MAX_TIMESERIES_POINTS) {
      this.latencyTimeseries = this.latencyTimeseries.slice(-MAX_TIMESERIES_POINTS);
    }
  }

  private cleanupOldData(): void {
    // Clean up old events
    if (this.events.length > MAX_EVENTS_IN_MEMORY) {
      this.events = this.events.slice(-MAX_EVENTS_IN_MEMORY);
    }

    // Clean up old sessions
    if (this.completedSessions.length > MAX_SESSIONS_IN_MEMORY) {
      this.completedSessions = this.completedSessions.slice(-MAX_SESSIONS_IN_MEMORY);
    }
  }

  recordEvent(
    type: AnalyticsEventType,
    data: {
      roomId?: string;
      connectionId?: string;
      userId?: string;
      metadata?: Record<string, unknown>;
    } = {}
  ): void {
    const event: AnalyticsEvent = {
      type,
      timestamp: new Date(),
      ...data,
    };

    this.events.push(event);
    this.processEvent(event);
  }

  private processEvent(event: AnalyticsEvent): void {
    switch (event.type) {
      case 'connection.open':
        this.totalConnections++;
        if (this.activeSessions.size + 1 > this.peakConnections) {
          this.peakConnections = this.activeSessions.size + 1;
        }
        break;

      case 'room.join':
        this.handleRoomJoin(event);
        break;

      case 'room.leave':
        this.handleRoomLeave(event);
        break;

      case 'room.create':
        if (this.roomStats.size + 1 > this.peakRooms) {
          this.peakRooms = this.roomStats.size + 1;
        }
        this.initializeRoomStats(event.roomId!);
        break;

      case 'room.destroy':
        // Keep stats for historical purposes
        break;

      case 'message.received':
      case 'message.sent':
        this.totalMessages++;
        this.messageCountLastMinute++;
        this.updateRoomMessageCount(event.roomId);
        this.updateSessionMessageCount(event.connectionId!, event.type);
        break;

      case 'sync.complete':
        this.updateRoomSyncCount(event.roomId);
        this.updateSessionSyncCount(event.connectionId!);
        break;

      case 'presence.update':
        this.updateSessionPresenceCount(event.connectionId!);
        break;

      case 'cursor.update':
        this.updateSessionCursorCount(event.connectionId!);
        break;

      case 'error':
        this.totalErrors++;
        break;
    }
  }

  private initializeRoomStats(roomId: string): void {
    if (!this.roomStats.has(roomId)) {
      this.roomStats.set(roomId, {
        roomId,
        createdAt: new Date(),
        lastActivityAt: new Date(),
        totalJoins: 0,
        totalLeaves: 0,
        peakConcurrentUsers: 0,
        currentUsers: 0,
        totalMessages: 0,
        totalSyncOperations: 0,
        averageSessionDuration: 0,
        documentSize: 0,
      });
    }
  }

  private handleRoomJoin(event: AnalyticsEvent): void {
    const { roomId, connectionId, userId } = event;
    if (!roomId || !connectionId) return;

    this.initializeRoomStats(roomId);
    const stats = this.roomStats.get(roomId)!;
    stats.totalJoins++;
    stats.currentUsers++;
    stats.lastActivityAt = new Date();
    if (stats.currentUsers > stats.peakConcurrentUsers) {
      stats.peakConcurrentUsers = stats.currentUsers;
    }

    // Start session tracking
    const sessionKey = `${connectionId}:${roomId}`;
    this.activeSessions.set(sessionKey, {
      connectionId,
      userId,
      roomId,
      joinedAt: new Date(),
      duration: 0,
      messagesSent: 0,
      messagesReceived: 0,
      cursorUpdates: 0,
      presenceUpdates: 0,
      syncOperations: 0,
    });
  }

  private handleRoomLeave(event: AnalyticsEvent): void {
    const { roomId, connectionId } = event;
    if (!roomId || !connectionId) return;

    const stats = this.roomStats.get(roomId);
    if (stats) {
      stats.totalLeaves++;
      stats.currentUsers = Math.max(0, stats.currentUsers - 1);
      stats.lastActivityAt = new Date();
    }

    // Complete session
    const sessionKey = `${connectionId}:${roomId}`;
    const session = this.activeSessions.get(sessionKey);
    if (session) {
      session.leftAt = new Date();
      session.duration = session.leftAt.getTime() - session.joinedAt.getTime();
      this.completedSessions.push(session);
      this.activeSessions.delete(sessionKey);

      // Update average session duration
      if (stats) {
        const allSessions = this.completedSessions.filter((s) => s.roomId === roomId);
        const totalDuration = allSessions.reduce((sum, s) => sum + s.duration, 0);
        stats.averageSessionDuration = totalDuration / allSessions.length;
      }
    }
  }

  private updateRoomMessageCount(roomId?: string): void {
    if (!roomId) return;
    const stats = this.roomStats.get(roomId);
    if (stats) {
      stats.totalMessages++;
      stats.lastActivityAt = new Date();
    }
  }

  private updateRoomSyncCount(roomId?: string): void {
    if (!roomId) return;
    const stats = this.roomStats.get(roomId);
    if (stats) {
      stats.totalSyncOperations++;
    }
  }

  private updateSessionMessageCount(
    connectionId: string,
    type: 'message.received' | 'message.sent'
  ): void {
    for (const [key, session] of this.activeSessions) {
      if (key.startsWith(`${connectionId}:`)) {
        if (type === 'message.received') {
          session.messagesReceived++;
        } else {
          session.messagesSent++;
        }
      }
    }
  }

  private updateSessionSyncCount(connectionId: string): void {
    for (const [key, session] of this.activeSessions) {
      if (key.startsWith(`${connectionId}:`)) {
        session.syncOperations++;
      }
    }
  }

  private updateSessionPresenceCount(connectionId: string): void {
    for (const [key, session] of this.activeSessions) {
      if (key.startsWith(`${connectionId}:`)) {
        session.presenceUpdates++;
      }
    }
  }

  private updateSessionCursorCount(connectionId: string): void {
    for (const [key, session] of this.activeSessions) {
      if (key.startsWith(`${connectionId}:`)) {
        session.cursorUpdates++;
      }
    }
  }

  recordLatency(latencyMs: number): void {
    this.latencySum += latencyMs;
    this.latencyCount++;
    this.latencyValues.push(latencyMs);
  }

  updateRoomDocumentSize(roomId: string, sizeBytes: number): void {
    const stats = this.roomStats.get(roomId);
    if (stats) {
      stats.documentSize = sizeBytes;
    }
  }

  getServerAnalytics(): ServerAnalytics {
    const now = Date.now();
    const uptime = now - this.serverStartedAt.getTime();
    const elapsed = (now - this.lastMinuteTimestamp) / 1000;
    const messagesPerSecond = this.messageCountLastMinute / Math.max(elapsed, 1);

    // Calculate latency percentiles
    const sortedLatencies = [...this.latencyValues].sort((a, b) => a - b);
    const getPercentile = (p: number) => {
      if (sortedLatencies.length === 0) return 0;
      const index = Math.ceil((p / 100) * sortedLatencies.length) - 1;
      return sortedLatencies[Math.max(0, index)] ?? 0;
    };

    return {
      serverStartedAt: this.serverStartedAt,
      uptime,
      totalConnections: this.totalConnections,
      activeConnections: this.activeSessions.size,
      totalRooms: this.roomStats.size,
      activeRooms: Array.from(this.roomStats.values()).filter((r) => r.currentUsers > 0).length,
      totalMessages: this.totalMessages,
      messagesPerSecond,
      peakConnections: this.peakConnections,
      peakRooms: this.peakRooms,
      errorRate: this.totalMessages > 0 ? this.totalErrors / this.totalMessages : 0,
      averageLatency: this.latencyCount > 0 ? this.latencySum / this.latencyCount : 0,
      p50Latency: getPercentile(50),
      p95Latency: getPercentile(95),
      p99Latency: getPercentile(99),
    };
  }

  getRoomAnalytics(roomId: string): RoomAnalytics | undefined {
    return this.roomStats.get(roomId);
  }

  getAllRoomAnalytics(query?: AnalyticsQuery): RoomAnalytics[] {
    let rooms = Array.from(this.roomStats.values());

    if (query?.roomIds) {
      rooms = rooms.filter((r) => query.roomIds!.includes(r.roomId));
    }

    if (query?.timeRange) {
      rooms = rooms.filter(
        (r) =>
          r.lastActivityAt >= query.timeRange!.start && r.lastActivityAt <= query.timeRange!.end
      );
    }

    // Sort by activity
    rooms.sort((a, b) => b.lastActivityAt.getTime() - a.lastActivityAt.getTime());

    // Apply pagination
    const offset = query?.offset ?? 0;
    const limit = query?.limit ?? 100;
    return rooms.slice(offset, offset + limit);
  }

  getSessionAnalytics(connectionId: string): UserSessionAnalytics[] {
    const active = Array.from(this.activeSessions.values()).filter(
      (s) => s.connectionId === connectionId
    );
    const completed = this.completedSessions.filter((s) => s.connectionId === connectionId);
    return [...active, ...completed];
  }

  getConnectionTimeseries(query?: AnalyticsQuery): TimeseriesDataPoint[] {
    return this.filterTimeseries(this.connectionTimeseries, query);
  }

  getMessageTimeseries(query?: AnalyticsQuery): TimeseriesDataPoint[] {
    return this.filterTimeseries(this.messageTimeseries, query);
  }

  getLatencyTimeseries(query?: AnalyticsQuery): TimeseriesDataPoint[] {
    return this.filterTimeseries(this.latencyTimeseries, query);
  }

  private filterTimeseries(
    data: TimeseriesDataPoint[],
    query?: AnalyticsQuery
  ): TimeseriesDataPoint[] {
    if (!query?.timeRange) return data;

    return data.filter(
      (point) =>
        point.timestamp >= query.timeRange!.start && point.timestamp <= query.timeRange!.end
    );
  }

  getCollaborationHeatmap(roomId: string): CollaborationHeatmap {
    const roomSessions = this.completedSessions.filter((s) => s.roomId === roomId);
    const activeSessions = Array.from(this.activeSessions.values()).filter(
      (s) => s.roomId === roomId
    );
    const allSessions = [...roomSessions, ...activeSessions];

    // Calculate hourly activity (0-23)
    const hourlyActivity = new Array(24).fill(0);
    for (const session of allSessions) {
      const hour = session.joinedAt.getHours();
      hourlyActivity[hour]++;
    }

    // Calculate daily activity (0-6, Sunday-Saturday)
    const dailyActivity = new Array(7).fill(0);
    for (const session of allSessions) {
      const day = session.joinedAt.getDay();
      dailyActivity[day]++;
    }

    // Calculate user overlap (who worked together)
    const userOverlap = new Map<string, string[]>();
    for (const session of allSessions) {
      if (!session.userId) continue;
      const overlapping = allSessions
        .filter(
          (s) =>
            s.userId &&
            s.userId !== session.userId &&
            s.joinedAt <= (session.leftAt ?? new Date()) &&
            (s.leftAt ?? new Date()) >= session.joinedAt
        )
        .map((s) => s.userId!);
      const existing = userOverlap.get(session.userId) ?? [];
      userOverlap.set(session.userId, [...new Set([...existing, ...overlapping])]);
    }

    return {
      roomId,
      hourlyActivity,
      dailyActivity,
      userOverlap,
    };
  }

  getRecentEvents(limit: number = 100): AnalyticsEvent[] {
    return this.events.slice(-limit);
  }

  reset(): void {
    this.events = [];
    this.roomStats.clear();
    this.activeSessions.clear();
    this.completedSessions = [];
    this.connectionTimeseries = [];
    this.messageTimeseries = [];
    this.latencyTimeseries = [];
    this.totalConnections = 0;
    this.totalMessages = 0;
    this.totalErrors = 0;
    this.peakConnections = 0;
    this.peakRooms = 0;
    this.latencySum = 0;
    this.latencyCount = 0;
    this.latencyValues = [];
  }
}

let globalCollector: AnalyticsCollector | null = null;

export function getAnalyticsCollector(): AnalyticsCollector {
  if (!globalCollector) {
    globalCollector = new AnalyticsCollector();
  }
  return globalCollector;
}
