import type {
  RateLimitConfig,
  RateLimitResult,
  ConnectionRateLimit,
} from './types';
import { DEFAULT_RATE_LIMIT_CONFIG } from './types';

export class RateLimiter {
  private config: RateLimitConfig;
  private connections: Map<string, ConnectionRateLimit> = new Map();
  private ipConnections: Map<string, Set<string>> = new Map();
  private cleanupInterval: ReturnType<typeof setInterval> | null = null;

  constructor(config: Partial<RateLimitConfig> = {}) {
    this.config = { ...DEFAULT_RATE_LIMIT_CONFIG, ...config };

    // Cleanup stale entries periodically
    this.cleanupInterval = setInterval(() => {
      this.cleanup();
    }, 60000);
  }

  /**
   * Check if a message from a connection should be allowed
   */
  checkMessage(connectionId: string, ip: string): RateLimitResult {
    if (!this.config.enabled) {
      return { allowed: true, remaining: Infinity, resetAt: 0, blocked: false };
    }

    // Skip rate limiting for allowed IPs
    if (this.config.skipIps?.includes(ip)) {
      return { allowed: true, remaining: Infinity, resetAt: 0, blocked: false };
    }

    const now = Date.now();
    let state = this.connections.get(connectionId);

    // Initialize state for new connections
    if (!state) {
      state = {
        connectionId,
        ip,
        messageCount: 0,
        windowStart: now,
        violations: 0,
        blockedUntil: null,
      };
      this.connections.set(connectionId, state);
      this.trackIpConnection(ip, connectionId);
    }

    // Check if blocked
    if (state.blockedUntil && now < state.blockedUntil) {
      return {
        allowed: false,
        remaining: 0,
        resetAt: state.blockedUntil,
        blocked: true,
        retryAfter: state.blockedUntil - now,
      };
    }

    // Reset block if expired
    if (state.blockedUntil && now >= state.blockedUntil) {
      state.blockedUntil = null;
      state.violations = Math.max(0, state.violations - 1); // Decay violations
    }

    // Reset window if expired
    if (now - state.windowStart >= this.config.windowMs) {
      state.messageCount = 0;
      state.windowStart = now;
    }

    // Check rate limit
    const resetAt = state.windowStart + this.config.windowMs;
    const remaining = this.config.maxMessages - state.messageCount - 1;

    if (state.messageCount >= this.config.maxMessages) {
      state.violations++;

      // Block if too many violations
      if (state.violations >= this.config.maxViolations) {
        const blockDuration =
          this.config.blockDurationMs *
          Math.pow(this.config.penaltyMultiplier, state.violations - this.config.maxViolations);
        state.blockedUntil = now + blockDuration;

        return {
          allowed: false,
          remaining: 0,
          resetAt: state.blockedUntil,
          blocked: true,
          retryAfter: blockDuration,
        };
      }

      return {
        allowed: false,
        remaining: 0,
        resetAt,
        blocked: false,
        retryAfter: resetAt - now,
      };
    }

    // Allow the message
    state.messageCount++;

    return {
      allowed: true,
      remaining: Math.max(0, remaining),
      resetAt,
      blocked: false,
    };
  }

  /**
   * Check if a new connection from an IP should be allowed
   */
  checkConnection(ip: string): RateLimitResult {
    if (!this.config.enabled) {
      return { allowed: true, remaining: Infinity, resetAt: 0, blocked: false };
    }

    if (this.config.skipIps?.includes(ip)) {
      return { allowed: true, remaining: Infinity, resetAt: 0, blocked: false };
    }

    const connections = this.ipConnections.get(ip);
    const currentCount = connections?.size ?? 0;

    if (currentCount >= this.config.maxConnectionsPerIp) {
      return {
        allowed: false,
        remaining: 0,
        resetAt: Date.now() + 60000, // Arbitrary, connections need to close
        blocked: false,
      };
    }

    return {
      allowed: true,
      remaining: this.config.maxConnectionsPerIp - currentCount - 1,
      resetAt: 0,
      blocked: false,
    };
  }

  /**
   * Check if a connection can join another room
   */
  checkRoomJoin(_connectionId: string, currentRoomCount: number): RateLimitResult {
    if (!this.config.enabled) {
      return { allowed: true, remaining: Infinity, resetAt: 0, blocked: false };
    }

    if (currentRoomCount >= this.config.maxRoomsPerConnection) {
      return {
        allowed: false,
        remaining: 0,
        resetAt: 0,
        blocked: false,
      };
    }

    return {
      allowed: true,
      remaining: this.config.maxRoomsPerConnection - currentRoomCount - 1,
      resetAt: 0,
      blocked: false,
    };
  }

  /**
   * Register a new connection
   */
  registerConnection(connectionId: string, ip: string): void {
    this.trackIpConnection(ip, connectionId);
  }

  /**
   * Remove a connection
   */
  removeConnection(connectionId: string): void {
    const state = this.connections.get(connectionId);
    if (state) {
      this.untrackIpConnection(state.ip, connectionId);
      this.connections.delete(connectionId);
    }
  }

  /**
   * Get stats about rate limiting
   */
  getStats(): {
    totalConnections: number;
    blockedConnections: number;
    totalViolations: number;
  } {
    let blockedConnections = 0;
    let totalViolations = 0;
    const now = Date.now();

    for (const state of this.connections.values()) {
      if (state.blockedUntil && now < state.blockedUntil) {
        blockedConnections++;
      }
      totalViolations += state.violations;
    }

    return {
      totalConnections: this.connections.size,
      blockedConnections,
      totalViolations,
    };
  }

  /**
   * Get state for a specific connection
   */
  getConnectionState(connectionId: string): ConnectionRateLimit | undefined {
    return this.connections.get(connectionId);
  }

  private trackIpConnection(ip: string, connectionId: string): void {
    let connections = this.ipConnections.get(ip);
    if (!connections) {
      connections = new Set();
      this.ipConnections.set(ip, connections);
    }
    connections.add(connectionId);
  }

  private untrackIpConnection(ip: string, connectionId: string): void {
    const connections = this.ipConnections.get(ip);
    if (connections) {
      connections.delete(connectionId);
      if (connections.size === 0) {
        this.ipConnections.delete(ip);
      }
    }
  }

  private cleanup(): void {
    const now = Date.now();
    const staleThreshold = now - this.config.windowMs * 10; // 10 windows ago

    for (const [connectionId, state] of this.connections) {
      // Remove entries that haven't been updated recently and aren't blocked
      if (state.windowStart < staleThreshold && !state.blockedUntil) {
        this.connections.delete(connectionId);
        this.untrackIpConnection(state.ip, connectionId);
      }
    }
  }

  /**
   * Destroy the rate limiter
   */
  destroy(): void {
    if (this.cleanupInterval) {
      clearInterval(this.cleanupInterval);
      this.cleanupInterval = null;
    }
    this.connections.clear();
    this.ipConnections.clear();
  }
}

let globalLimiter: RateLimiter | null = null;

export function getRateLimiter(config?: Partial<RateLimitConfig>): RateLimiter {
  if (!globalLimiter) {
    globalLimiter = new RateLimiter(config);
  }
  return globalLimiter;
}
