export interface RateLimitConfig {
  /**
   * Enable rate limiting
   * @default true
   */
  enabled: boolean;

  /**
   * Maximum messages per window per connection
   * @default 100
   */
  maxMessages: number;

  /**
   * Time window in milliseconds
   * @default 1000 (1 second)
   */
  windowMs: number;

  /**
   * Maximum connections per IP
   * @default 10
   */
  maxConnectionsPerIp: number;

  /**
   * Maximum rooms per connection
   * @default 5
   */
  maxRoomsPerConnection: number;

  /**
   * Skip rate limiting for certain IPs (e.g., localhost)
   */
  skipIps?: string[];

  /**
   * Custom penalty multiplier for repeated violations
   * @default 2
   */
  penaltyMultiplier: number;

  /**
   * Block duration in ms after max violations
   * @default 60000 (1 minute)
   */
  blockDurationMs: number;

  /**
   * Max violations before blocking
   * @default 5
   */
  maxViolations: number;
}

export const DEFAULT_RATE_LIMIT_CONFIG: RateLimitConfig = {
  enabled: true,
  maxMessages: 100,
  windowMs: 1000,
  maxConnectionsPerIp: 10,
  maxRoomsPerConnection: 5,
  skipIps: ['127.0.0.1', '::1'],
  penaltyMultiplier: 2,
  blockDurationMs: 60000,
  maxViolations: 5,
};

export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  resetAt: number;
  blocked: boolean;
  retryAfter?: number;
}

export interface ConnectionRateLimit {
  connectionId: string;
  ip: string;
  messageCount: number;
  windowStart: number;
  violations: number;
  blockedUntil: number | null;
}
