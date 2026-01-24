import type { StorageAdapter } from './interface';

export interface RedisStorageOptions {
  url: string;
  keyPrefix?: string;
}

/**
 * Redis storage adapter for persistent document state.
 * Uses ioredis for Redis connection.
 */
export class RedisStorage implements StorageAdapter {
  private client: RedisClient | null = null;
  private keyPrefix: string;
  private url: string;

  constructor(options: RedisStorageOptions) {
    this.url = options.url;
    this.keyPrefix = options.keyPrefix ?? 'presence:doc:';
  }

  private async getClient(): Promise<RedisClient> {
    if (!this.client) {
      // Dynamic import to make ioredis optional
      const { Redis } = await import('ioredis');
      this.client = new Redis(this.url) as RedisClient;
    }
    return this.client;
  }

  private getKey(roomId: string): string {
    return `${this.keyPrefix}${roomId}`;
  }

  async getDocument(roomId: string): Promise<Uint8Array | null> {
    const client = await this.getClient();
    const data = await client.getBuffer(this.getKey(roomId));
    return data ?? null;
  }

  async saveDocument(roomId: string, state: Uint8Array): Promise<void> {
    const client = await this.getClient();
    await client.set(this.getKey(roomId), Buffer.from(state));
  }

  async deleteDocument(roomId: string): Promise<void> {
    const client = await this.getClient();
    await client.del(this.getKey(roomId));
  }

  async hasDocument(roomId: string): Promise<boolean> {
    const client = await this.getClient();
    const exists = await client.exists(this.getKey(roomId));
    return exists === 1;
  }

  async listRooms(): Promise<string[]> {
    const client = await this.getClient();
    const keys = await client.keys(`${this.keyPrefix}*`);
    return keys.map((key) => key.slice(this.keyPrefix.length));
  }

  async close(): Promise<void> {
    if (this.client) {
      await this.client.quit();
      this.client = null;
    }
  }
}

// Type for Redis client to avoid full ioredis import
interface RedisClient {
  getBuffer(key: string): Promise<Buffer | null>;
  set(key: string, value: Buffer): Promise<string>;
  del(key: string): Promise<number>;
  exists(key: string): Promise<number>;
  keys(pattern: string): Promise<string[]>;
  quit(): Promise<string>;
}

export function createRedisStorage(options: RedisStorageOptions): RedisStorage {
  return new RedisStorage(options);
}
