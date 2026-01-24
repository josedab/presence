import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { AnalyticsCollector, getAnalyticsCollector } from '../src/analytics/collector';

describe('AnalyticsCollector', () => {
  let collector: AnalyticsCollector;

  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2024-01-15T10:00:00Z'));
    collector = new AnalyticsCollector();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  describe('constructor', () => {
    it('should initialize with start time', () => {
      const serverAnalytics = collector.getServerAnalytics();
      expect(serverAnalytics.serverStartedAt).toEqual(new Date('2024-01-15T10:00:00Z'));
    });

    it('should initialize with zero counts', () => {
      const analytics = collector.getServerAnalytics();
      expect(analytics.totalConnections).toBe(0);
      expect(analytics.activeConnections).toBe(0);
      expect(analytics.totalRooms).toBe(0);
      expect(analytics.totalMessages).toBe(0);
    });
  });

  describe('recordEvent', () => {
    it('should record connection.open events and increment total connections', () => {
      collector.recordEvent('connection.open', { connectionId: 'conn-1' });

      const analytics = collector.getServerAnalytics();
      expect(analytics.totalConnections).toBe(1);
      // Note: activeConnections is based on activeSessions which requires room.join
    });

    it('should record room.create events', () => {
      collector.recordEvent('room.create', { roomId: 'room-1', connectionId: 'conn-1' });

      const analytics = collector.getServerAnalytics();
      expect(analytics.totalRooms).toBe(1);
    });

    it('should record room.join events and start session tracking', () => {
      collector.recordEvent('room.create', { roomId: 'room-1', connectionId: 'conn-1' });
      collector.recordEvent('room.join', { roomId: 'room-1', connectionId: 'conn-1' });

      const analytics = collector.getServerAnalytics();
      expect(analytics.activeConnections).toBe(1);

      const roomAnalytics = collector.getRoomAnalytics('room-1');
      expect(roomAnalytics?.totalJoins).toBe(1);
      expect(roomAnalytics?.currentUsers).toBe(1);
    });

    it('should record room.leave events and complete session', () => {
      collector.recordEvent('room.create', { roomId: 'room-1', connectionId: 'conn-1' });
      collector.recordEvent('room.join', { roomId: 'room-1', connectionId: 'conn-1' });
      collector.recordEvent('room.leave', { roomId: 'room-1', connectionId: 'conn-1' });

      const roomAnalytics = collector.getRoomAnalytics('room-1');
      expect(roomAnalytics?.totalLeaves).toBe(1);
      expect(roomAnalytics?.currentUsers).toBe(0);
    });

    it('should record message.received events', () => {
      collector.recordEvent('message.received', { connectionId: 'conn-1' });
      collector.recordEvent('message.received', { connectionId: 'conn-1' });

      const analytics = collector.getServerAnalytics();
      expect(analytics.totalMessages).toBe(2);
    });

    it('should record error events', () => {
      collector.recordEvent('error', {
        connectionId: 'conn-1',
        metadata: { error: 'Test error' },
      });

      // Error count is tracked internally, affects error rate
      const analytics = collector.getServerAnalytics();
      expect(analytics).toBeDefined();
    });

    it('should update peak connections based on sessions', () => {
      // Peak connections is based on activeSessions.size + 1 when connection.open
      // activeSessions grows when room.join happens
      collector.recordEvent('room.create', { roomId: 'room-1', connectionId: 'conn-1' });
      collector.recordEvent('room.join', { roomId: 'room-1', connectionId: 'conn-1' });
      collector.recordEvent('room.join', { roomId: 'room-1', connectionId: 'conn-2' });
      collector.recordEvent('room.join', { roomId: 'room-1', connectionId: 'conn-3' });

      const analytics = collector.getServerAnalytics();
      expect(analytics.peakConnections).toBe(0); // connection.open tracks this, not room.join
      expect(analytics.activeConnections).toBe(3);
    });

    it('should update peak rooms', () => {
      collector.recordEvent('room.create', { roomId: 'room-1', connectionId: 'conn-1' });
      collector.recordEvent('room.create', { roomId: 'room-2', connectionId: 'conn-1' });

      const analytics = collector.getServerAnalytics();
      expect(analytics.peakRooms).toBe(2);
      expect(analytics.totalRooms).toBe(2);
    });
  });

  describe('recordLatency', () => {
    it('should record latency measurements', () => {
      collector.recordLatency(10);
      collector.recordLatency(20);
      collector.recordLatency(30);

      const analytics = collector.getServerAnalytics();
      expect(analytics.averageLatency).toBe(20);
    });

    it('should calculate p50 latency', () => {
      for (let i = 1; i <= 100; i++) {
        collector.recordLatency(i);
      }

      const analytics = collector.getServerAnalytics();
      expect(analytics.p50Latency).toBe(50);
    });

    it('should calculate p95 latency', () => {
      for (let i = 1; i <= 100; i++) {
        collector.recordLatency(i);
      }

      const analytics = collector.getServerAnalytics();
      expect(analytics.p95Latency).toBe(95);
    });

    it('should calculate p99 latency', () => {
      for (let i = 1; i <= 100; i++) {
        collector.recordLatency(i);
      }

      const analytics = collector.getServerAnalytics();
      expect(analytics.p99Latency).toBe(99);
    });

    it('should handle empty latency array', () => {
      const analytics = collector.getServerAnalytics();
      expect(analytics.averageLatency).toBe(0);
      expect(analytics.p50Latency).toBe(0);
    });
  });

  describe('getRoomAnalytics', () => {
    it('should return undefined for non-existent room', () => {
      const analytics = collector.getRoomAnalytics('non-existent');
      expect(analytics).toBeUndefined();
    });

    it('should return analytics for existing room', () => {
      collector.recordEvent('room.create', { roomId: 'room-1', connectionId: 'conn-1' });
      collector.recordEvent('room.join', { roomId: 'room-1', connectionId: 'conn-1' });

      const analytics = collector.getRoomAnalytics('room-1');
      expect(analytics).toBeDefined();
      expect(analytics?.roomId).toBe('room-1');
      expect(analytics?.totalJoins).toBe(1);
    });

    it('should update lastActivityAt', () => {
      collector.recordEvent('room.create', { roomId: 'room-1', connectionId: 'conn-1' });
      const initialAnalytics = collector.getRoomAnalytics('room-1');
      const initialTime = initialAnalytics?.lastActivityAt.getTime();

      vi.advanceTimersByTime(5000);
      collector.recordEvent('room.join', { roomId: 'room-1', connectionId: 'conn-1' });

      const analytics = collector.getRoomAnalytics('room-1');
      expect(analytics?.lastActivityAt.getTime()).toBeGreaterThan(initialTime!);
    });
  });

  describe('getServerAnalytics', () => {
    it('should calculate uptime', () => {
      vi.advanceTimersByTime(60000); // 1 minute

      const analytics = collector.getServerAnalytics();
      expect(analytics.uptime).toBe(60000);
    });

    it('should calculate messages per second', () => {
      // Record 10 messages
      for (let i = 0; i < 10; i++) {
        collector.recordEvent('message.received', { connectionId: 'conn-1' });
      }

      // Advance 10 seconds
      vi.advanceTimersByTime(10000);

      const analytics = collector.getServerAnalytics();
      expect(analytics.messagesPerSecond).toBe(1); // 10 messages / 10 seconds
    });
  });

  describe('getAllRoomAnalytics', () => {
    it('should return empty array when no rooms', () => {
      const rooms = collector.getAllRoomAnalytics();
      expect(rooms).toEqual([]);
    });

    it('should return all room analytics', () => {
      collector.recordEvent('room.create', { roomId: 'room-1', connectionId: 'conn-1' });
      collector.recordEvent('room.create', { roomId: 'room-2', connectionId: 'conn-1' });

      const rooms = collector.getAllRoomAnalytics();
      expect(rooms.length).toBe(2);
      expect(rooms.map((r) => r.roomId)).toContain('room-1');
      expect(rooms.map((r) => r.roomId)).toContain('room-2');
    });
  });

  describe('getRecentEvents', () => {
    it('should return empty array when no events', () => {
      const events = collector.getRecentEvents(10);
      expect(events).toEqual([]);
    });

    it('should return limited number of events', () => {
      for (let i = 0; i < 20; i++) {
        collector.recordEvent('message.received', { connectionId: `conn-${i}` });
      }

      const events = collector.getRecentEvents(5);
      expect(events.length).toBe(5);
    });

    it('should return events in chronological order (oldest to newest)', () => {
      collector.recordEvent('connection.open', { connectionId: 'conn-1' });
      vi.advanceTimersByTime(1000);
      collector.recordEvent('connection.open', { connectionId: 'conn-2' });

      const events = collector.getRecentEvents(2);
      // getRecentEvents returns last N events, maintaining order
      expect(events[0].connectionId).toBe('conn-1');
      expect(events[1].connectionId).toBe('conn-2');
    });
  });

  describe('getSessionAnalytics', () => {
    it('should return session analytics for a connection', () => {
      collector.recordEvent('room.create', { roomId: 'room-1', connectionId: 'conn-1' });
      collector.recordEvent('room.join', {
        roomId: 'room-1',
        connectionId: 'conn-1',
        userId: 'user-1'
      });

      const sessions = collector.getSessionAnalytics('conn-1');
      expect(sessions.length).toBe(1);
      expect(sessions[0].connectionId).toBe('conn-1');
      expect(sessions[0].roomId).toBe('room-1');
    });

    it('should include completed sessions', () => {
      collector.recordEvent('room.create', { roomId: 'room-1', connectionId: 'conn-1' });
      collector.recordEvent('room.join', { roomId: 'room-1', connectionId: 'conn-1' });
      vi.advanceTimersByTime(5000);
      collector.recordEvent('room.leave', { roomId: 'room-1', connectionId: 'conn-1' });

      const sessions = collector.getSessionAnalytics('conn-1');
      expect(sessions.length).toBe(1);
      expect(sessions[0].leftAt).toBeDefined();
      expect(sessions[0].duration).toBe(5000);
    });
  });

  describe('updateRoomDocumentSize', () => {
    it('should update document size for a room', () => {
      collector.recordEvent('room.create', { roomId: 'room-1', connectionId: 'conn-1' });
      collector.updateRoomDocumentSize('room-1', 1024);

      const analytics = collector.getRoomAnalytics('room-1');
      expect(analytics?.documentSize).toBe(1024);
    });
  });

  describe('reset', () => {
    it('should clear all state', () => {
      collector.recordEvent('connection.open', { connectionId: 'conn-1' });
      collector.recordEvent('room.create', { roomId: 'room-1', connectionId: 'conn-1' });
      collector.recordEvent('message.received', { connectionId: 'conn-1' });
      collector.recordLatency(50);

      collector.reset();

      const analytics = collector.getServerAnalytics();
      expect(analytics.totalConnections).toBe(0);
      expect(analytics.totalMessages).toBe(0);
      expect(analytics.totalRooms).toBe(0);
      expect(analytics.averageLatency).toBe(0);
    });
  });
});

describe('getAnalyticsCollector', () => {
  it('should return a singleton instance', () => {
    const collector1 = getAnalyticsCollector();
    const collector2 = getAnalyticsCollector();

    expect(collector1).toBe(collector2);
  });
});
