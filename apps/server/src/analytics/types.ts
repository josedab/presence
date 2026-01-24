export interface RoomAnalytics {
  roomId: string;
  createdAt: Date;
  lastActivityAt: Date;
  totalJoins: number;
  totalLeaves: number;
  peakConcurrentUsers: number;
  currentUsers: number;
  totalMessages: number;
  totalSyncOperations: number;
  averageSessionDuration: number;
  documentSize: number;
}

export interface UserSessionAnalytics {
  connectionId: string;
  userId?: string;
  roomId: string;
  joinedAt: Date;
  leftAt?: Date;
  duration: number;
  messagesSent: number;
  messagesReceived: number;
  cursorUpdates: number;
  presenceUpdates: number;
  syncOperations: number;
}

export interface ServerAnalytics {
  serverStartedAt: Date;
  uptime: number;
  totalConnections: number;
  activeConnections: number;
  totalRooms: number;
  activeRooms: number;
  totalMessages: number;
  messagesPerSecond: number;
  peakConnections: number;
  peakRooms: number;
  errorRate: number;
  averageLatency: number;
  p50Latency: number;
  p95Latency: number;
  p99Latency: number;
}

export interface TimeseriesDataPoint {
  timestamp: Date;
  value: number;
}

export interface AnalyticsTimeRange {
  start: Date;
  end: Date;
  granularity: 'minute' | 'hour' | 'day';
}

export interface AnalyticsQuery {
  timeRange?: AnalyticsTimeRange;
  roomIds?: string[];
  userIds?: string[];
  limit?: number;
  offset?: number;
}

export interface CollaborationHeatmap {
  roomId: string;
  hourlyActivity: number[]; // 24 hours
  dailyActivity: number[]; // 7 days
  userOverlap: Map<string, string[]>; // userId -> concurrent userIds
}

export interface AnalyticsEvent {
  type: AnalyticsEventType;
  timestamp: Date;
  roomId?: string;
  connectionId?: string;
  userId?: string;
  metadata?: Record<string, unknown>;
}

export type AnalyticsEventType =
  | 'connection.open'
  | 'connection.close'
  | 'room.join'
  | 'room.leave'
  | 'room.create'
  | 'room.destroy'
  | 'message.received'
  | 'message.sent'
  | 'sync.start'
  | 'sync.complete'
  | 'presence.update'
  | 'cursor.update'
  | 'error'
  | 'rate_limit.connection'
  | 'rate_limit.message'
  | 'rate_limit.room_join';
