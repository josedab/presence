# ADR-0007: Pluggable Storage Adapter Pattern

## Status

Accepted

## Context

The Presence server needs to persist document state so that:
- Users joining a room see existing content
- Content survives server restarts
- Multiple server instances can share state (horizontal scaling)

Different deployment scenarios have different storage requirements:

1. **Local Development**: In-memory storage is fine. Fast, no setup required.

2. **Single Server Production**: Could use file system or SQLite. Simple but doesn't scale horizontally.

3. **Multi-Server Production**: Needs shared storage like Redis, PostgreSQL, or S3. Enables horizontal scaling and failover.

4. **Serverless/Edge**: May need specialized storage (Cloudflare KV, DynamoDB). Different consistency guarantees.

We needed a design that:
- Works out of the box for development (zero config)
- Scales to production without code changes
- Supports different storage backends
- Doesn't leak storage details into business logic

## Decision

We will implement a **pluggable storage adapter pattern** with a common interface and multiple implementations.

### Storage Interface

```typescript
// apps/server/src/storage/interface.ts
export interface StorageAdapter {
  // Document state (Yjs binary)
  getDocument(roomId: string): Promise<Uint8Array | null>;
  saveDocument(roomId: string, state: Uint8Array): Promise<void>;
  deleteDocument(roomId: string): Promise<void>;

  // Room metadata
  getRoomMetadata(roomId: string): Promise<RoomMetadata | null>;
  setRoomMetadata(roomId: string, metadata: RoomMetadata): Promise<void>;

  // Lifecycle
  initialize(): Promise<void>;
  shutdown(): Promise<void>;
}
```

### Implementations

1. **MemoryStorage**: Default for development. Stores everything in-process Map.

2. **RedisStorage**: Production-ready. Uses Redis for shared state across instances.

Future implementations could include:
- PostgreSQL with BYTEA columns
- S3 for large documents
- Cloudflare KV for edge deployments

### Configuration

```typescript
// Environment-based selection
const storage = process.env.STORAGE_TYPE === 'redis'
  ? new RedisStorage({ url: process.env.REDIS_URL })
  : new MemoryStorage();
```

## Consequences

### Positive

- **Zero-Config Development**: `pnpm dev` works immediately with MemoryStorage. No Redis/database setup needed.

- **Production Ready**: Switch to Redis by setting environment variables. No code changes.

- **Testability**: Unit tests use MemoryStorage. No external dependencies in CI.

- **Future Flexibility**: Adding PostgreSQL or S3 storage requires only a new adapter implementation.

- **Clean Separation**: RoomManager doesn't know or care about storage implementation. Easy to reason about.

### Negative

- **Lowest Common Denominator**: Interface must work for all backends. Can't use Redis-specific features like pub/sub or Lua scripts in the storage layer.

- **Consistency Variations**: Memory is always consistent. Redis might have replication lag. Applications must handle this.

- **Two Codepaths**: Production uses different storage than development. Bugs could hide until deployment.

### Neutral

- **Initialization Order**: Storage must be initialized before accepting connections. Server startup handles this.

## Implementation Details

### MemoryStorage

```typescript
// apps/server/src/storage/memory.ts
export class MemoryStorage implements StorageAdapter {
  private documents = new Map<string, Uint8Array>();
  private metadata = new Map<string, RoomMetadata>();

  async getDocument(roomId: string): Promise<Uint8Array | null> {
    return this.documents.get(roomId) ?? null;
  }

  async saveDocument(roomId: string, state: Uint8Array): Promise<void> {
    this.documents.set(roomId, state);
  }

  async deleteDocument(roomId: string): Promise<void> {
    this.documents.delete(roomId);
    this.metadata.delete(roomId);
  }

  async initialize(): Promise<void> {
    // No-op for memory storage
  }

  async shutdown(): Promise<void> {
    this.documents.clear();
    this.metadata.clear();
  }
}
```

### RedisStorage

```typescript
// apps/server/src/storage/redis.ts
export class RedisStorage implements StorageAdapter {
  private client: Redis;

  constructor(options: RedisStorageOptions) {
    this.client = new Redis(options.url);
  }

  async getDocument(roomId: string): Promise<Uint8Array | null> {
    const data = await this.client.getBuffer(`doc:${roomId}`);
    return data ?? null;
  }

  async saveDocument(roomId: string, state: Uint8Array): Promise<void> {
    await this.client.set(`doc:${roomId}`, Buffer.from(state));
  }

  async deleteDocument(roomId: string): Promise<void> {
    await this.client.del(`doc:${roomId}`, `meta:${roomId}`);
  }

  async initialize(): Promise<void> {
    await this.client.ping();
  }

  async shutdown(): Promise<void> {
    await this.client.quit();
  }
}
```

### RoomManager Usage

```typescript
// apps/server/src/rooms/room-manager.ts
export class RoomManager {
  constructor(private storage: StorageAdapter) {}

  async createRoom(roomId: string): Promise<Room> {
    // Load existing document state if any
    const existingState = await this.storage.getDocument(roomId);

    const room = new Room(roomId);
    if (existingState) {
      room.applyState(existingState);
    }

    // Save on updates
    room.onUpdate((state) => {
      this.storage.saveDocument(roomId, state);
    });

    return room;
  }
}
```

### Server Initialization

```typescript
// apps/server/src/server.ts
async function createServer() {
  // Select storage based on config
  const storage = config.storage.type === 'redis'
    ? new RedisStorage({ url: config.storage.redisUrl })
    : new MemoryStorage();

  // Initialize storage before accepting connections
  await storage.initialize();

  const roomManager = new RoomManager(storage);
  const server = createFastifyServer(roomManager);

  // Clean shutdown
  process.on('SIGTERM', async () => {
    await server.close();
    await storage.shutdown();
  });

  return server;
}
```

### Configuration Schema

```typescript
// apps/server/src/config/index.ts
const configSchema = z.object({
  storage: z.object({
    type: z.enum(['memory', 'redis']).default('memory'),
    redisUrl: z.string().optional(),
  }),
});
```

## References

- [Repository Pattern](https://martinfowler.com/eaaCatalog/repository.html)
- [Dependency Injection](https://en.wikipedia.org/wiki/Dependency_injection)
- Related files:
  - `apps/server/src/storage/interface.ts` - StorageAdapter interface
  - `apps/server/src/storage/memory.ts` - MemoryStorage implementation
  - `apps/server/src/storage/redis.ts` - RedisStorage implementation
  - `apps/server/src/rooms/room-manager.ts` - Consumer of storage
