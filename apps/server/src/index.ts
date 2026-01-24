export { PresenceServer, createServer, type PresenceServerOptions } from './server';
export { type ServerConfig, loadConfig, configSchema } from './config';
export { Connection, type ConnectionInfo } from './rooms/connection';
export { ServerRoom, type RoomUser } from './rooms/room';
export { RoomManager } from './rooms/room-manager';
export { type StorageAdapter } from './storage/interface';
export { MemoryStorage, createMemoryStorage } from './storage/memory';
export { RedisStorage, createRedisStorage, type RedisStorageOptions } from './storage/redis';
export { AuthManager, JWTAuthenticator, APIKeyAuthenticator, createAuthManager, type AuthResult } from './auth';
export { SimpleMetrics, getMetrics, registerMetricsRoutes } from './metrics';
export {
  WebhookDispatcher,
  createWebhookDispatcher,
  type WebhookEvent,
  type WebhookEventType,
  type WebhookDispatcherOptions,
} from './webhooks';
export {
  YjsSyncHandler,
  AwarenessSyncHandler,
  encodeSyncStep1,
  encodeSyncStep2,
  encodeSyncUpdate,
  encodeAwarenessUpdate,
  decodeSyncMessage,
} from './sync';

// Start server if run directly
const isMainModule = import.meta.url === `file://${process.argv[1]}`;

if (isMainModule) {
  const { createServer } = await import('./server');
  const server = createServer();

  server.start().catch((error) => {
    console.error('Failed to start server:', error);
    process.exit(1);
  });

  process.on('SIGINT', async () => {
    await server.stop();
    process.exit(0);
  });

  process.on('SIGTERM', async () => {
    await server.stop();
    process.exit(0);
  });
}
