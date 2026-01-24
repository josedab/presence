import type { OfflineStorageAdapter, OfflineMetadata } from './types';

const DB_NAME = 'presence-offline';
const DB_VERSION = 1;

const STORES = {
  DOCUMENTS: 'documents',
  UPDATES: 'pending-updates',
  METADATA: 'metadata',
} as const;

export class IndexedDBStorage implements OfflineStorageAdapter {
  private db: IDBDatabase | null = null;
  private dbPromise: Promise<IDBDatabase> | null = null;

  private async getDB(): Promise<IDBDatabase> {
    if (this.db) return this.db;
    if (this.dbPromise) return this.dbPromise;

    this.dbPromise = new Promise((resolve, reject) => {
      const request = indexedDB.open(DB_NAME, DB_VERSION);

      request.onerror = () => {
        reject(new Error('Failed to open IndexedDB'));
      };

      request.onsuccess = () => {
        this.db = request.result;
        resolve(this.db);
      };

      request.onupgradeneeded = (event) => {
        const db = (event.target as IDBOpenDBRequest).result;

        // Documents store
        if (!db.objectStoreNames.contains(STORES.DOCUMENTS)) {
          db.createObjectStore(STORES.DOCUMENTS, { keyPath: 'roomId' });
        }

        // Pending updates store
        if (!db.objectStoreNames.contains(STORES.UPDATES)) {
          const updatesStore = db.createObjectStore(STORES.UPDATES, {
            keyPath: 'id',
            autoIncrement: true,
          });
          updatesStore.createIndex('roomId', 'roomId', { unique: false });
        }

        // Metadata store
        if (!db.objectStoreNames.contains(STORES.METADATA)) {
          db.createObjectStore(STORES.METADATA, { keyPath: 'roomId' });
        }
      };
    });

    return this.dbPromise;
  }

  async setDocument(roomId: string, state: Uint8Array): Promise<void> {
    const db = await this.getDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORES.DOCUMENTS, 'readwrite');
      const store = tx.objectStore(STORES.DOCUMENTS);
      const request = store.put({ roomId, state, updatedAt: new Date().toISOString() });

      request.onsuccess = () => resolve();
      request.onerror = () => reject(new Error('Failed to store document'));
    });
  }

  async getDocument(roomId: string): Promise<Uint8Array | null> {
    const db = await this.getDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORES.DOCUMENTS, 'readonly');
      const store = tx.objectStore(STORES.DOCUMENTS);
      const request = store.get(roomId);

      request.onsuccess = () => {
        const result = request.result;
        resolve(result ? result.state : null);
      };
      request.onerror = () => reject(new Error('Failed to get document'));
    });
  }

  async deleteDocument(roomId: string): Promise<void> {
    const db = await this.getDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(
        [STORES.DOCUMENTS, STORES.UPDATES, STORES.METADATA],
        'readwrite'
      );

      tx.objectStore(STORES.DOCUMENTS).delete(roomId);
      tx.objectStore(STORES.METADATA).delete(roomId);

      // Delete all pending updates for this room
      const updatesStore = tx.objectStore(STORES.UPDATES);
      const index = updatesStore.index('roomId');
      const cursorRequest = index.openCursor(IDBKeyRange.only(roomId));

      cursorRequest.onsuccess = (event) => {
        const cursor = (event.target as IDBRequest<IDBCursorWithValue>).result;
        if (cursor) {
          cursor.delete();
          cursor.continue();
        }
      };

      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(new Error('Failed to delete document'));
    });
  }

  async getDocumentIds(): Promise<string[]> {
    const db = await this.getDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORES.DOCUMENTS, 'readonly');
      const store = tx.objectStore(STORES.DOCUMENTS);
      const request = store.getAllKeys();

      request.onsuccess = () => {
        resolve(request.result as string[]);
      };
      request.onerror = () => reject(new Error('Failed to get document IDs'));
    });
  }

  async queueUpdate(roomId: string, update: Uint8Array): Promise<void> {
    const db = await this.getDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction([STORES.UPDATES, STORES.METADATA], 'readwrite');
      const updatesStore = tx.objectStore(STORES.UPDATES);
      const metadataStore = tx.objectStore(STORES.METADATA);

      // Add the update
      updatesStore.add({
        roomId,
        update,
        createdAt: new Date().toISOString(),
      });

      // Update metadata
      const metadataRequest = metadataStore.get(roomId);
      metadataRequest.onsuccess = () => {
        const existing = metadataRequest.result as OfflineMetadata | undefined;
        const metadata: OfflineMetadata = {
          roomId,
          lastSyncedAt: existing?.lastSyncedAt ?? null,
          lastModifiedAt: new Date(),
          pendingUpdateCount: (existing?.pendingUpdateCount ?? 0) + 1,
          documentSizeBytes: existing?.documentSizeBytes ?? 0,
          isStale: true,
        };
        metadataStore.put(metadata);
      };

      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(new Error('Failed to queue update'));
    });
  }

  async getPendingUpdates(roomId: string): Promise<Uint8Array[]> {
    const db = await this.getDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORES.UPDATES, 'readonly');
      const store = tx.objectStore(STORES.UPDATES);
      const index = store.index('roomId');
      const request = index.getAll(IDBKeyRange.only(roomId));

      request.onsuccess = () => {
        const results = request.result || [];
        resolve(results.map((r: { update: Uint8Array }) => r.update));
      };
      request.onerror = () => reject(new Error('Failed to get pending updates'));
    });
  }

  async clearPendingUpdates(roomId: string): Promise<void> {
    const db = await this.getDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction([STORES.UPDATES, STORES.METADATA], 'readwrite');
      const updatesStore = tx.objectStore(STORES.UPDATES);
      const metadataStore = tx.objectStore(STORES.METADATA);
      const index = updatesStore.index('roomId');

      // Delete all updates for this room
      const cursorRequest = index.openCursor(IDBKeyRange.only(roomId));
      cursorRequest.onsuccess = (event) => {
        const cursor = (event.target as IDBRequest<IDBCursorWithValue>).result;
        if (cursor) {
          cursor.delete();
          cursor.continue();
        }
      };

      // Update metadata
      const metadataRequest = metadataStore.get(roomId);
      metadataRequest.onsuccess = () => {
        const existing = metadataRequest.result as OfflineMetadata | undefined;
        if (existing) {
          existing.pendingUpdateCount = 0;
          existing.lastSyncedAt = new Date();
          existing.isStale = false;
          metadataStore.put(existing);
        }
      };

      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(new Error('Failed to clear pending updates'));
    });
  }

  async getMetadata(roomId: string): Promise<OfflineMetadata | null> {
    const db = await this.getDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORES.METADATA, 'readonly');
      const store = tx.objectStore(STORES.METADATA);
      const request = store.get(roomId);

      request.onsuccess = () => {
        const result = request.result;
        if (result) {
          resolve({
            ...result,
            lastSyncedAt: result.lastSyncedAt ? new Date(result.lastSyncedAt) : null,
            lastModifiedAt: new Date(result.lastModifiedAt),
          });
        } else {
          resolve(null);
        }
      };
      request.onerror = () => reject(new Error('Failed to get metadata'));
    });
  }

  async setMetadata(_roomId: string, metadata: OfflineMetadata): Promise<void> {
    const db = await this.getDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORES.METADATA, 'readwrite');
      const store = tx.objectStore(STORES.METADATA);
      const request = store.put({
        ...metadata,
        lastSyncedAt: metadata.lastSyncedAt?.toISOString() ?? null,
        lastModifiedAt: metadata.lastModifiedAt.toISOString(),
      });

      request.onsuccess = () => resolve();
      request.onerror = () => reject(new Error('Failed to set metadata'));
    });
  }

  async clear(): Promise<void> {
    const db = await this.getDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(
        [STORES.DOCUMENTS, STORES.UPDATES, STORES.METADATA],
        'readwrite'
      );

      tx.objectStore(STORES.DOCUMENTS).clear();
      tx.objectStore(STORES.UPDATES).clear();
      tx.objectStore(STORES.METADATA).clear();

      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(new Error('Failed to clear storage'));
    });
  }

  close(): void {
    if (this.db) {
      this.db.close();
      this.db = null;
      this.dbPromise = null;
    }
  }
}

export function createIndexedDBStorage(): IndexedDBStorage {
  return new IndexedDBStorage();
}
