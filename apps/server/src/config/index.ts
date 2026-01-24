import { z } from 'zod';
import { DEFAULT_RATE_LIMIT_CONFIG } from '../rate-limit';

const rateLimitSchema = z.object({
  enabled: z.coerce.boolean().default(DEFAULT_RATE_LIMIT_CONFIG.enabled),
  maxMessages: z.coerce.number().default(DEFAULT_RATE_LIMIT_CONFIG.maxMessages),
  windowMs: z.coerce.number().default(DEFAULT_RATE_LIMIT_CONFIG.windowMs),
  maxConnectionsPerIp: z.coerce.number().default(DEFAULT_RATE_LIMIT_CONFIG.maxConnectionsPerIp),
  maxRoomsPerConnection: z.coerce.number().default(DEFAULT_RATE_LIMIT_CONFIG.maxRoomsPerConnection),
  skipIps: z.array(z.string()).default(DEFAULT_RATE_LIMIT_CONFIG.skipIps ?? []),
  penaltyMultiplier: z.coerce.number().default(DEFAULT_RATE_LIMIT_CONFIG.penaltyMultiplier),
  blockDurationMs: z.coerce.number().default(DEFAULT_RATE_LIMIT_CONFIG.blockDurationMs),
  maxViolations: z.coerce.number().default(DEFAULT_RATE_LIMIT_CONFIG.maxViolations),
});

const configSchema = z.object({
  // Server
  port: z.coerce.number().default(3000),
  host: z.string().default('0.0.0.0'),

  // Authentication
  jwtSecret: z.string().optional(),
  apiKeys: z.array(z.string()).default([]),

  // Storage
  storageType: z.enum(['memory', 'redis']).default('memory'),
  redisUrl: z.string().optional(),

  // Limits
  maxConnectionsPerRoom: z.coerce.number().default(100),
  maxRoomsPerConnection: z.coerce.number().default(10),
  messageRateLimit: z.coerce.number().default(100), // per second

  // Rate Limiting
  rateLimit: rateLimitSchema.default({}),

  // Timeouts
  connectionTimeout: z.coerce.number().default(10000),
  heartbeatInterval: z.coerce.number().default(30000),
  awarenessTimeout: z.coerce.number().default(30000),

  // Logging
  logLevel: z.enum(['fatal', 'error', 'warn', 'info', 'debug', 'trace']).default('info'),

  // CORS
  corsOrigin: z.string().default('*'),

  // Webhooks
  webhookUrl: z.string().optional(),
  webhookSecret: z.string().optional(),
});

export type ServerConfig = z.infer<typeof configSchema>;

export function loadConfig(): ServerConfig {
  const env = {
    port: process.env.PRESENCE_PORT ?? process.env.PORT,
    host: process.env.PRESENCE_HOST ?? process.env.HOST,
    jwtSecret: process.env.PRESENCE_JWT_SECRET,
    apiKeys: process.env.PRESENCE_API_KEYS?.split(',').filter(Boolean) ?? [],
    storageType: process.env.PRESENCE_STORAGE_TYPE,
    redisUrl: process.env.PRESENCE_REDIS_URL ?? process.env.REDIS_URL,
    maxConnectionsPerRoom: process.env.PRESENCE_MAX_CONNECTIONS_PER_ROOM,
    maxRoomsPerConnection: process.env.PRESENCE_MAX_ROOMS_PER_CONNECTION,
    messageRateLimit: process.env.PRESENCE_MESSAGE_RATE_LIMIT,
    connectionTimeout: process.env.PRESENCE_CONNECTION_TIMEOUT,
    heartbeatInterval: process.env.PRESENCE_HEARTBEAT_INTERVAL,
    awarenessTimeout: process.env.PRESENCE_AWARENESS_TIMEOUT,
    logLevel: process.env.PRESENCE_LOG_LEVEL ?? process.env.LOG_LEVEL,
    corsOrigin: process.env.PRESENCE_CORS_ORIGIN,
    webhookUrl: process.env.PRESENCE_WEBHOOK_URL,
    webhookSecret: process.env.PRESENCE_WEBHOOK_SECRET,
    rateLimit: {
      enabled: process.env.PRESENCE_RATE_LIMIT_ENABLED,
      maxMessages: process.env.PRESENCE_RATE_LIMIT_MAX_MESSAGES,
      windowMs: process.env.PRESENCE_RATE_LIMIT_WINDOW_MS,
      maxConnectionsPerIp: process.env.PRESENCE_RATE_LIMIT_MAX_CONNECTIONS_PER_IP,
      maxRoomsPerConnection: process.env.PRESENCE_RATE_LIMIT_MAX_ROOMS_PER_CONNECTION,
      skipIps: process.env.PRESENCE_RATE_LIMIT_SKIP_IPS?.split(',').filter(Boolean),
      penaltyMultiplier: process.env.PRESENCE_RATE_LIMIT_PENALTY_MULTIPLIER,
      blockDurationMs: process.env.PRESENCE_RATE_LIMIT_BLOCK_DURATION_MS,
      maxViolations: process.env.PRESENCE_RATE_LIMIT_MAX_VIOLATIONS,
    },
  };

  return configSchema.parse(env);
}

export { configSchema };
