import type { StorageAdapter } from './interface';

export class MemoryStorage implements StorageAdapter {
  private documents: Map<string, Uint8Array> = new Map();

  async getDocument(roomId: string): Promise<Uint8Array | null> {
    return this.documents.get(roomId) ?? null;
  }

  async saveDocument(roomId: string, state: Uint8Array): Promise<void> {
    this.documents.set(roomId, state);
  }

  async deleteDocument(roomId: string): Promise<void> {
    this.documents.delete(roomId);
  }

  async hasDocument(roomId: string): Promise<boolean> {
    return this.documents.has(roomId);
  }

  async listRooms(): Promise<string[]> {
    return Array.from(this.documents.keys());
  }

  async close(): Promise<void> {
    this.documents.clear();
  }
}

export function createMemoryStorage(): MemoryStorage {
  return new MemoryStorage();
}
