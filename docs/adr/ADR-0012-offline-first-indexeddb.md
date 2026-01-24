# ADR-0012: Offline-First with IndexedDB Persistence

## Status

Accepted

## Context

Real-world users don't have perfect internet connections. They:

- Work on trains, planes, and in coffee shops with spotty WiFi
- Have mobile connections that drop briefly
- Experience ISP outages
- Work in buildings with poor connectivity

A collaboration SDK that fails when offline provides poor user experience. Users expect to:

1. Continue editing when connection drops
2. See their changes reflected immediately (not wait for server round-trip)
3. Have changes sync automatically when connection restores
4. Not lose work due to network issues

### Offline Challenges

1. **Document State**: Where do we store the document when offline?
2. **Pending Updates**: How do we queue changes made offline?
3. **Conflict Resolution**: What if others edited while we were offline?
4. **Storage Limits**: Browser storage has quotas (typically 50MB-unlimited depending on browser)
5. **Cache Invalidation**: When is cached data stale?

### Storage Options

| Option | Capacity | Persistence | Binary Support | Async |
|--------|----------|-------------|----------------|-------|
| localStorage | 5-10MB | Yes | No (base64) | No |
| sessionStorage | 5-10MB | No (session) | No | No |
| IndexedDB | 50MB-unlimited | Yes | Yes | Yes |
| Cache API | Varies | Yes | Yes | Yes |

## Decision

We will implement **offline-first support** using **IndexedDB** for persistence, with automatic sync on reconnection.

### Architecture

```
┌─────────────────────────────────────────────────────────┐
│                    OfflineManager                        │
├─────────────────────────────────────────────────────────┤
│  - Monitors connection state                            │
│  - Queues updates when offline                          │
│  - Flushes queue on reconnection                        │
│  - Coordinates with PresenceProvider                    │
└──────────────────────┬──────────────────────────────────┘
                       │
         ┌─────────────▼─────────────┐
         │   IndexedDBStorage        │
         ├───────────────────────────┤
         │  Documents:               │
         │    - roomId → Uint8Array  │
         │  PendingUpdates:          │
         │    - id → Uint8Array      │
         │  Metadata:                │
         │    - roomId → timestamps  │
         └───────────────────────────┘
```

### Key Behaviors

1. **On Document Change**: Save to IndexedDB immediately, send to server if connected
2. **On Disconnect**: Continue saving locally, queue updates for later
3. **On Reconnect**: Flush pending updates, merge with server state
4. **On Room Join**: Load from IndexedDB first, then sync with server

## Consequences

### Positive

- **Resilient UX**: Users can work through network hiccups without noticing.

- **Instant Feedback**: Changes apply locally immediately, no server round-trip for perceived latency.

- **No Data Loss**: Pending changes persist across browser restarts.

- **Efficient Sync**: On reconnect, we send only the diff (via Yjs state vectors), not full document.

- **Large Document Support**: IndexedDB handles documents much larger than localStorage's 5MB limit.

### Negative

- **Complexity**: Significant added complexity in state management. More edge cases to handle.

- **Storage Quotas**: Need to handle quota exceeded errors gracefully.

- **Stale Data**: Users might see outdated content briefly before sync completes.

- **Merge Conflicts**: While CRDTs handle conflicts automatically, the results might surprise users who were offline for extended periods.

- **Browser Support**: IndexedDB has quirks across browsers. Safari's implementation historically had issues (now mostly resolved).

### Neutral

- **Opt-In**: Offline support is enabled via configuration. Applications can disable if not needed.

## Implementation Details

### Storage Interface

```typescript
// packages/core/src/offline/storage.ts
export interface OfflineStorageAdapter {
  // Document state
  getDocument(roomId: string): Promise<Uint8Array | null>;
  saveDocument(roomId: string, state: Uint8Array): Promise<void>;
  deleteDocument(roomId: string): Promise<void>;

  // Pending updates (for offline changes)
  getPendingUpdates(roomId: string): Promise<Uint8Array[]>;
  addPendingUpdate(roomId: string, update: Uint8Array): Promise<void>;
  clearPendingUpdates(roomId: string): Promise<void>;

  // Metadata
  getMetadata(roomId: string): Promise<OfflineMetadata | null>;
  setMetadata(roomId: string, metadata: OfflineMetadata): Promise<void>;
}

export interface OfflineMetadata {
  lastSyncedAt: number;
  lastModifiedAt: number;
  pendingUpdateCount: number;
}
```

### IndexedDB Implementation

```typescript
// packages/core/src/offline/indexeddb-storage.ts
export class IndexedDBStorage implements OfflineStorageAdapter {
  private db: IDBDatabase | null = null;
  private dbName = 'presence-offline';
  private version = 1;

  async initialize(): Promise<void> {
    return new Promise((resolve, reject) => {
      const request = indexedDB.open(this.dbName, this.version);

      request.onerror = () => reject(request.error);
      request.onsuccess = () => {
        this.db = request.result;
        resolve();
      };

      request.onupgradeneeded = (event) => {
        const db = (event.target as IDBOpenDBRequest).result;

        // Documents store
        if (!db.objectStoreNames.contains('documents')) {
          db.createObjectStore('documents', { keyPath: 'roomId' });
        }

        // Pending updates store
        if (!db.objectStoreNames.contains('pendingUpdates')) {
          const store = db.createObjectStore('pendingUpdates', {
            keyPath: 'id',
            autoIncrement: true,
          });
          store.createIndex('roomId', 'roomId', { unique: false });
        }

        // Metadata store
        if (!db.objectStoreNames.contains('metadata')) {
          db.createObjectStore('metadata', { keyPath: 'roomId' });
        }
      };
    });
  }

  async saveDocument(roomId: string, state: Uint8Array): Promise<void> {
    const tx = this.db!.transaction('documents', 'readwrite');
    const store = tx.objectStore('documents');
    await this.promisifyRequest(store.put({ roomId, state }));
  }

  async getDocument(roomId: string): Promise<Uint8Array | null> {
    const tx = this.db!.transaction('documents', 'readonly');
    const store = tx.objectStore('documents');
    const result = await this.promisifyRequest(store.get(roomId));
    return result?.state ?? null;
  }

  async addPendingUpdate(roomId: string, update: Uint8Array): Promise<void> {
    const tx = this.db!.transaction('pendingUpdates', 'readwrite');
    const store = tx.objectStore('pendingUpdates');
    await this.promisifyRequest(store.add({
      roomId,
      update,
      timestamp: Date.now(),
    }));
  }

  async getPendingUpdates(roomId: string): Promise<Uint8Array[]> {
    const tx = this.db!.transaction('pendingUpdates', 'readonly');
    const store = tx.objectStore('pendingUpdates');
    const index = store.index('roomId');
    const results = await this.promisifyRequest(index.getAll(roomId));
    return results.map((r: { update: Uint8Array }) => r.update);
  }

  private promisifyRequest<T>(request: IDBRequest<T>): Promise<T> {
    return new Promise((resolve, reject) => {
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
  }
}
```

### Offline Manager

```typescript
// packages/core/src/offline/offline-manager.ts
export class OfflineManager {
  private isOnline = navigator.onLine;
  private storage: OfflineStorageAdapter;

  constructor(storage: OfflineStorageAdapter) {
    this.storage = storage;
    this.setupNetworkListeners();
  }

  private setupNetworkListeners(): void {
    window.addEventListener('online', () => this.handleOnline());
    window.addEventListener('offline', () => this.handleOffline());
  }

  private handleOnline(): void {
    this.isOnline = true;
    this.emit('online');
    this.flushPendingUpdates();
  }

  private handleOffline(): void {
    this.isOnline = false;
    this.emit('offline');
  }

  async flushPendingUpdates(): Promise<void> {
    for (const roomId of this.activeRooms) {
      const updates = await this.storage.getPendingUpdates(roomId);
      if (updates.length === 0) continue;

      try {
        // Apply all pending updates to the room
        for (const update of updates) {
          await this.rooms.get(roomId)?.applyUpdate(update);
        }
        await this.storage.clearPendingUpdates(roomId);
      } catch (error) {
        console.error(`Failed to flush updates for room ${roomId}:`, error);
      }
    }
  }

  // Called when document changes
  async handleDocumentUpdate(
    roomId: string,
    update: Uint8Array,
    state: Uint8Array
  ): Promise<void> {
    // Always save to IndexedDB
    await this.storage.saveDocument(roomId, state);

    if (!this.isOnline) {
      // Queue update for later sync
      await this.storage.addPendingUpdate(roomId, update);
    }
    // If online, the update is sent via normal WebSocket path
  }

  // Called when joining a room
  async loadCachedDocument(roomId: string): Promise<Uint8Array | null> {
    return this.storage.getDocument(roomId);
  }
}
```

### Integration with Room

```typescript
// packages/core/src/room.ts
export class Room<TPresence> {
  async join(): Promise<void> {
    // Step 1: Load cached document (instant local state)
    const cached = await this.offlineManager?.loadCachedDocument(this.id);
    if (cached) {
      this.document.applyState(cached);
      this.emit('loaded', { source: 'cache' });
    }

    // Step 2: Connect and sync with server
    if (this.client.isConnected) {
      const serverState = await this.syncWithServer();
      // Yjs automatically merges cached + server state
      this.emit('synced', { source: 'server' });
    }

    // Step 3: Flush any pending offline changes
    await this.offlineManager?.flushPendingUpdates();
  }
}
```

### Configuration

```typescript
// packages/core/src/types/offline.ts
export interface OfflineConfig {
  enabled: boolean;
  storage?: OfflineStorageAdapter; // Custom storage adapter
  maxPendingUpdates?: number;      // Limit queue size
  maxDocumentAge?: number;         // Max age before cache is stale
}

export const DEFAULT_OFFLINE_CONFIG: OfflineConfig = {
  enabled: false,
  maxPendingUpdates: 1000,
  maxDocumentAge: 7 * 24 * 60 * 60 * 1000, // 7 days
};
```

### Usage

```typescript
import { createPresenceClient, createIndexedDBStorage } from '@presence/core';

const client = createPresenceClient({
  serverUrl: 'wss://presence.example.com',
  offline: {
    enabled: true,
    storage: createIndexedDBStorage(),
  },
});

// Room automatically uses offline support
const room = client.enter('my-room');

// Listen for offline/online events
client.subscribe('offline', () => {
  showOfflineIndicator();
});

client.subscribe('online', () => {
  hideOfflineIndicator();
});
```

## References

- [IndexedDB API](https://developer.mozilla.org/en-US/docs/Web/API/IndexedDB_API)
- [Offline-First Web Apps](https://developer.chrome.com/docs/workbox/offline-first/)
- Related files:
  - `packages/core/src/offline/offline-manager.ts` - OfflineManager
  - `packages/core/src/offline/indexeddb-storage.ts` - IndexedDB adapter
  - `packages/core/src/offline/index.ts` - Exports
