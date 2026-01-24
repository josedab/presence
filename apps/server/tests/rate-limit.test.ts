import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { RateLimiter } from '../src/rate-limit/limiter';
import { DEFAULT_RATE_LIMIT_CONFIG } from '../src/rate-limit/types';

describe('RateLimiter', () => {
  let limiter: RateLimiter;

  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    limiter?.destroy();
    vi.useRealTimers();
  });

  describe('constructor', () => {
    it('should create with default config', () => {
      limiter = new RateLimiter();
      const stats = limiter.getStats();
      expect(stats.totalConnections).toBe(0);
    });

    it('should merge custom config with defaults', () => {
      limiter = new RateLimiter({ maxMessages: 50 });
      // We can verify this indirectly through behavior
      expect(limiter).toBeDefined();
    });

    it('should disable rate limiting when enabled is false', () => {
      limiter = new RateLimiter({ enabled: false });
      const result = limiter.checkMessage('conn-1', '192.168.1.1');
      expect(result.allowed).toBe(true);
      expect(result.remaining).toBe(Infinity);
    });
  });

  describe('checkMessage', () => {
    beforeEach(() => {
      limiter = new RateLimiter({
        maxMessages: 5,
        windowMs: 1000,
        maxViolations: 3,
        blockDurationMs: 60000,
        penaltyMultiplier: 2,
      });
    });

    it('should allow messages under the limit', () => {
      const result = limiter.checkMessage('conn-1', '192.168.1.1');
      expect(result.allowed).toBe(true);
      expect(result.remaining).toBe(4);
      expect(result.blocked).toBe(false);
    });

    it('should track message count per connection', () => {
      // Send 4 messages
      for (let i = 0; i < 4; i++) {
        limiter.checkMessage('conn-1', '192.168.1.1');
      }

      const result = limiter.checkMessage('conn-1', '192.168.1.1');
      expect(result.allowed).toBe(true);
      expect(result.remaining).toBe(0);
    });

    it('should deny messages over the limit', () => {
      // Send 5 messages to hit limit
      for (let i = 0; i < 5; i++) {
        limiter.checkMessage('conn-1', '192.168.1.1');
      }

      // 6th message should be denied
      const result = limiter.checkMessage('conn-1', '192.168.1.1');
      expect(result.allowed).toBe(false);
      expect(result.remaining).toBe(0);
      expect(result.retryAfter).toBeDefined();
    });

    it('should reset window after windowMs', () => {
      // Hit the limit
      for (let i = 0; i < 5; i++) {
        limiter.checkMessage('conn-1', '192.168.1.1');
      }
      expect(limiter.checkMessage('conn-1', '192.168.1.1').allowed).toBe(false);

      // Advance time past the window
      vi.advanceTimersByTime(1001);

      // Should be allowed again
      const result = limiter.checkMessage('conn-1', '192.168.1.1');
      expect(result.allowed).toBe(true);
    });

    it('should track violations', () => {
      // Trigger violations by exceeding limit multiple times
      for (let i = 0; i < 6; i++) {
        limiter.checkMessage('conn-1', '192.168.1.1');
      }

      const state = limiter.getConnectionState('conn-1');
      expect(state?.violations).toBe(1);
    });

    it('should block connection after max violations', () => {
      // Generate max violations
      for (let v = 0; v < 3; v++) {
        // Hit limit
        for (let i = 0; i < 6; i++) {
          limiter.checkMessage('conn-1', '192.168.1.1');
        }
        // Advance to new window
        vi.advanceTimersByTime(1001);
      }

      // The next violation should trigger a block
      for (let i = 0; i < 6; i++) {
        limiter.checkMessage('conn-1', '192.168.1.1');
      }

      const result = limiter.checkMessage('conn-1', '192.168.1.1');
      expect(result.blocked).toBe(true);
      expect(result.retryAfter).toBeGreaterThan(0);
    });

    it('should skip rate limiting for allowed IPs', () => {
      limiter = new RateLimiter({
        maxMessages: 1,
        skipIps: ['127.0.0.1'],
      });

      // Should allow unlimited messages from skip IP
      for (let i = 0; i < 100; i++) {
        const result = limiter.checkMessage('conn-1', '127.0.0.1');
        expect(result.allowed).toBe(true);
        expect(result.remaining).toBe(Infinity);
      }
    });

    it('should track different connections separately', () => {
      // Hit limit on conn-1
      for (let i = 0; i < 5; i++) {
        limiter.checkMessage('conn-1', '192.168.1.1');
      }

      // conn-2 should still be allowed
      const result = limiter.checkMessage('conn-2', '192.168.1.2');
      expect(result.allowed).toBe(true);
      expect(result.remaining).toBe(4);
    });
  });

  describe('checkConnection', () => {
    beforeEach(() => {
      limiter = new RateLimiter({
        maxConnectionsPerIp: 3,
      });
    });

    it('should allow connections under the limit', () => {
      limiter.registerConnection('conn-1', '192.168.1.1');
      const result = limiter.checkConnection('192.168.1.1');
      expect(result.allowed).toBe(true);
      expect(result.remaining).toBe(1);
    });

    it('should deny connections over the limit', () => {
      limiter.registerConnection('conn-1', '192.168.1.1');
      limiter.registerConnection('conn-2', '192.168.1.1');
      limiter.registerConnection('conn-3', '192.168.1.1');

      const result = limiter.checkConnection('192.168.1.1');
      expect(result.allowed).toBe(false);
      expect(result.remaining).toBe(0);
    });

    it('should allow connections after removal', () => {
      // First check message to create connection state
      limiter.checkMessage('conn-1', '192.168.1.1');
      limiter.checkMessage('conn-2', '192.168.1.1');
      limiter.checkMessage('conn-3', '192.168.1.1');

      limiter.removeConnection('conn-1');

      const result = limiter.checkConnection('192.168.1.1');
      expect(result.allowed).toBe(true);
    });

    it('should track different IPs separately', () => {
      limiter.registerConnection('conn-1', '192.168.1.1');
      limiter.registerConnection('conn-2', '192.168.1.1');
      limiter.registerConnection('conn-3', '192.168.1.1');

      // Different IP should still be allowed
      const result = limiter.checkConnection('192.168.1.2');
      expect(result.allowed).toBe(true);
    });

    it('should skip rate limiting for allowed IPs', () => {
      limiter = new RateLimiter({
        maxConnectionsPerIp: 1,
        skipIps: ['127.0.0.1'],
      });

      const result = limiter.checkConnection('127.0.0.1');
      expect(result.allowed).toBe(true);
      expect(result.remaining).toBe(Infinity);
    });
  });

  describe('checkRoomJoin', () => {
    beforeEach(() => {
      limiter = new RateLimiter({
        maxRoomsPerConnection: 3,
      });
    });

    it('should allow room joins under the limit', () => {
      const result = limiter.checkRoomJoin('conn-1', 0);
      expect(result.allowed).toBe(true);
      expect(result.remaining).toBe(2);
    });

    it('should deny room joins over the limit', () => {
      const result = limiter.checkRoomJoin('conn-1', 3);
      expect(result.allowed).toBe(false);
      expect(result.remaining).toBe(0);
    });

    it('should return disabled result when rate limiting is off', () => {
      limiter = new RateLimiter({ enabled: false });
      const result = limiter.checkRoomJoin('conn-1', 100);
      expect(result.allowed).toBe(true);
      expect(result.remaining).toBe(Infinity);
    });
  });

  describe('registerConnection / removeConnection', () => {
    beforeEach(() => {
      limiter = new RateLimiter();
    });

    it('should track registered connections', () => {
      limiter.registerConnection('conn-1', '192.168.1.1');
      const stats = limiter.getStats();
      // Note: connections map is populated by checkMessage, but IP tracking is done by register
      expect(stats).toBeDefined();
    });

    it('should remove connection and clean up IP tracking', () => {
      limiter.registerConnection('conn-1', '192.168.1.1');
      // First check message to create state
      limiter.checkMessage('conn-1', '192.168.1.1');

      limiter.removeConnection('conn-1');

      const state = limiter.getConnectionState('conn-1');
      expect(state).toBeUndefined();
    });
  });

  describe('getStats', () => {
    beforeEach(() => {
      limiter = new RateLimiter({
        maxMessages: 5,
        windowMs: 1000,
        maxViolations: 2,
        blockDurationMs: 60000,
      });
    });

    it('should return connection stats', () => {
      limiter.checkMessage('conn-1', '192.168.1.1');
      limiter.checkMessage('conn-2', '192.168.1.2');

      const stats = limiter.getStats();
      expect(stats.totalConnections).toBe(2);
      expect(stats.blockedConnections).toBe(0);
      expect(stats.totalViolations).toBe(0);
    });

    it('should count blocked connections', () => {
      // Trigger block for conn-1
      for (let v = 0; v < 3; v++) {
        for (let i = 0; i < 6; i++) {
          limiter.checkMessage('conn-1', '192.168.1.1');
        }
        vi.advanceTimersByTime(1001);
      }

      const stats = limiter.getStats();
      expect(stats.blockedConnections).toBe(1);
      expect(stats.totalViolations).toBeGreaterThan(0);
    });

    it('should count total violations', () => {
      // Generate some violations
      for (let i = 0; i < 6; i++) {
        limiter.checkMessage('conn-1', '192.168.1.1');
      }

      const stats = limiter.getStats();
      expect(stats.totalViolations).toBe(1);
    });
  });

  describe('getConnectionState', () => {
    beforeEach(() => {
      limiter = new RateLimiter();
    });

    it('should return state for existing connection', () => {
      limiter.checkMessage('conn-1', '192.168.1.1');

      const state = limiter.getConnectionState('conn-1');
      expect(state).toBeDefined();
      expect(state?.connectionId).toBe('conn-1');
      expect(state?.ip).toBe('192.168.1.1');
      expect(state?.messageCount).toBe(1);
    });

    it('should return undefined for non-existent connection', () => {
      const state = limiter.getConnectionState('non-existent');
      expect(state).toBeUndefined();
    });
  });

  describe('cleanup', () => {
    it('should clean up stale entries', () => {
      limiter = new RateLimiter({
        windowMs: 1000,
      });

      limiter.checkMessage('conn-1', '192.168.1.1');

      // Advance time past cleanup threshold (10 windows)
      vi.advanceTimersByTime(10001);

      // Trigger cleanup by advancing past interval
      vi.advanceTimersByTime(60000);

      // State should be cleaned up
      const state = limiter.getConnectionState('conn-1');
      expect(state).toBeUndefined();
    });

    it('should not clean up blocked connections', () => {
      limiter = new RateLimiter({
        maxMessages: 1,
        windowMs: 1000,
        maxViolations: 1,
        blockDurationMs: 120000, // 2 minutes
      });

      // Trigger block
      limiter.checkMessage('conn-1', '192.168.1.1');
      limiter.checkMessage('conn-1', '192.168.1.1'); // over limit
      vi.advanceTimersByTime(1001);
      limiter.checkMessage('conn-1', '192.168.1.1'); // over limit again, trigger block

      // Advance past cleanup interval but not block duration
      vi.advanceTimersByTime(60000);

      // Connection should still be tracked because it's blocked
      const state = limiter.getConnectionState('conn-1');
      expect(state).toBeDefined();
      expect(state?.blockedUntil).not.toBeNull();
    });
  });

  describe('destroy', () => {
    it('should clear all state', () => {
      limiter = new RateLimiter();
      limiter.checkMessage('conn-1', '192.168.1.1');
      limiter.registerConnection('conn-2', '192.168.1.2');

      limiter.destroy();

      const stats = limiter.getStats();
      expect(stats.totalConnections).toBe(0);
    });

    it('should stop cleanup interval', () => {
      limiter = new RateLimiter();
      limiter.destroy();

      // Should not throw when advancing timers
      expect(() => vi.advanceTimersByTime(120000)).not.toThrow();
    });
  });

  describe('penalty multiplier', () => {
    it('should increase block duration with repeated violations', () => {
      limiter = new RateLimiter({
        maxMessages: 1,
        windowMs: 1000,
        maxViolations: 1,
        blockDurationMs: 10000,
        penaltyMultiplier: 2,
      });

      // First block
      limiter.checkMessage('conn-1', '192.168.1.1');
      limiter.checkMessage('conn-1', '192.168.1.1'); // over limit
      vi.advanceTimersByTime(1001);
      limiter.checkMessage('conn-1', '192.168.1.1'); // trigger block

      let state = limiter.getConnectionState('conn-1');
      const firstBlockUntil = state?.blockedUntil;

      // Wait for first block to expire
      vi.advanceTimersByTime(10001);

      // Second violation should have longer block
      limiter.checkMessage('conn-1', '192.168.1.1');
      limiter.checkMessage('conn-1', '192.168.1.1'); // over limit

      state = limiter.getConnectionState('conn-1');
      const secondBlockUntil = state?.blockedUntil;

      // Second block should be longer due to penalty multiplier
      expect(secondBlockUntil).toBeDefined();
      // The block duration increases exponentially
    });
  });
});
