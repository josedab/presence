import type { PresenceDocument } from '../document';
import { EventEmitter } from '../utils/event-emitter';
import type {
  OfflineStorageAdapter,
  OfflineState,
  OfflineConfig,
  OfflineMetadata,
} from './types';
import { DEFAULT_OFFLINE_CONFIG } from './types';
import { createIndexedDBStorage } from './indexeddb-storage';

interface OfflineManagerEvents {
  stateChange: [state: OfflineState];
  syncStart: [roomId: string];
  syncComplete: [roomId: string];
  syncError: [roomId: string, error: Error];
  offlineChange: [isOnline: boolean];
  pendingUpdatesChange: [roomId: string, count: number];
  [key: string]: unknown[];
}

export class OfflineManager extends EventEmitter<OfflineManagerEvents> {
  private config: OfflineConfig;
  private storage: OfflineStorageAdapter;
  private state: OfflineState;
  private syncIntervalId: ReturnType<typeof setInterval> | null = null;
  private documentListeners: Map<string, () => void> = new Map();
  private isDestroyed = false;

  constructor(config: Partial<OfflineConfig> = {}) {
    super();
    this.config = { ...DEFAULT_OFFLINE_CONFIG, ...config };
    this.storage = this.config.storage ?? createIndexedDBStorage();
    this.state = {
      isOnline: typeof navigator !== 'undefined' ? navigator.onLine : true,
      isSyncing: false,
      pendingUpdates: 0,
      lastSyncedAt: null,
      syncError: null,
    };

    if (this.config.enabled) {
      this.setupOnlineListener();
      if (this.config.backgroundSync) {
        this.startBackgroundSync();
      }
    }
  }

  private setupOnlineListener(): void {
    if (typeof window === 'undefined') return;

    const handleOnline = () => {
      this.state.isOnline = true;
      this.emit('offlineChange', true);
      this.emit('stateChange', { ...this.state });
      // Trigger sync when coming back online
      this.syncAll().catch(console.error);
    };

    const handleOffline = () => {
      this.state.isOnline = false;
      this.emit('offlineChange', false);
      this.emit('stateChange', { ...this.state });
    };

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
  }

  private startBackgroundSync(): void {
    if (this.syncIntervalId) return;

    this.syncIntervalId = setInterval(() => {
      if (this.state.isOnline && !this.state.isSyncing) {
        this.syncAll().catch(console.error);
      }
    }, this.config.backgroundSyncInterval);
  }

  private stopBackgroundSync(): void {
    if (this.syncIntervalId) {
      clearInterval(this.syncIntervalId);
      this.syncIntervalId = null;
    }
  }

  get isOnline(): boolean {
    return this.state.isOnline;
  }

  get isSyncing(): boolean {
    return this.state.isSyncing;
  }

  get pendingUpdateCount(): number {
    return this.state.pendingUpdates;
  }

  getState(): OfflineState {
    return { ...this.state };
  }

  /**
   * Register a document for offline support
   */
  async registerDocument(roomId: string, doc: PresenceDocument): Promise<void> {
    if (!this.config.enabled) return;

    // Load any existing offline state
    const offlineState = await this.storage.getDocument(roomId);
    if (offlineState) {
      doc.applyState(offlineState);
    }

    // Listen for document updates to persist
    const unsubscribe = doc.onUpdate((update) => {
      if (update.origin === 'local') {
        this.handleLocalUpdate(roomId, doc, update.update).catch(console.error);
      }
    });

    this.documentListeners.set(roomId, unsubscribe);
  }

  /**
   * Unregister a document
   */
  unregisterDocument(roomId: string): void {
    const unsubscribe = this.documentListeners.get(roomId);
    if (unsubscribe) {
      unsubscribe();
      this.documentListeners.delete(roomId);
    }
  }

  /**
   * Handle a local update - persist to offline storage
   */
  private async handleLocalUpdate(
    roomId: string,
    doc: PresenceDocument,
    update: Uint8Array
  ): Promise<void> {
    try {
      // Save full document state
      const state = doc.getState();
      await this.storage.setDocument(roomId, state);

      // If offline, queue the update for later sync
      if (!this.state.isOnline) {
        await this.storage.queueUpdate(roomId, update);

        // Update pending count
        const metadata = await this.storage.getMetadata(roomId);
        const pendingCount = metadata?.pendingUpdateCount ?? 1;
        this.state.pendingUpdates = pendingCount;
        this.emit('pendingUpdatesChange', roomId, pendingCount);
        this.emit('stateChange', { ...this.state });
      }

      // Update metadata
      await this.storage.setMetadata(roomId, {
        roomId,
        lastSyncedAt: this.state.isOnline ? new Date() : null,
        lastModifiedAt: new Date(),
        pendingUpdateCount: this.state.isOnline ? 0 : (await this.storage.getMetadata(roomId))?.pendingUpdateCount ?? 1,
        documentSizeBytes: state.length,
        isStale: !this.state.isOnline,
      });
    } catch (error) {
      console.error('Failed to persist offline update:', error);
    }
  }

  /**
   * Sync all pending updates for all rooms
   */
  async syncAll(): Promise<void> {
    if (!this.state.isOnline || this.state.isSyncing) return;

    const roomIds = await this.storage.getDocumentIds();
    for (const roomId of roomIds) {
      await this.syncRoom(roomId);
    }
  }

  /**
   * Sync a specific room
   */
  async syncRoom(
    roomId: string,
    sendUpdate?: (update: Uint8Array) => Promise<void>
  ): Promise<void> {
    if (!this.state.isOnline) return;

    this.state.isSyncing = true;
    this.emit('syncStart', roomId);
    this.emit('stateChange', { ...this.state });

    try {
      // Get pending updates
      const updates = await this.storage.getPendingUpdates(roomId);

      if (updates.length > 0 && sendUpdate) {
        // Send each update
        for (const update of updates) {
          await sendUpdate(update);
        }
      }

      // Clear pending updates after successful sync
      await this.storage.clearPendingUpdates(roomId);

      // Update state
      this.state.lastSyncedAt = new Date();
      this.state.syncError = null;
      this.state.pendingUpdates = 0;

      this.emit('syncComplete', roomId);
    } catch (error) {
      this.state.syncError = error instanceof Error ? error : new Error(String(error));
      this.emit('syncError', roomId, this.state.syncError);
    } finally {
      this.state.isSyncing = false;
      this.emit('stateChange', { ...this.state });
    }
  }

  /**
   * Get metadata for a room's offline state
   */
  async getMetadata(roomId: string): Promise<OfflineMetadata | null> {
    return this.storage.getMetadata(roomId);
  }

  /**
   * Get all offline document IDs
   */
  async getOfflineDocuments(): Promise<string[]> {
    return this.storage.getDocumentIds();
  }

  /**
   * Check if there are pending changes for a room
   */
  async hasPendingChanges(roomId: string): Promise<boolean> {
    const updates = await this.storage.getPendingUpdates(roomId);
    return updates.length > 0;
  }

  /**
   * Clear all offline data
   */
  async clearAll(): Promise<void> {
    await this.storage.clear();
    this.state.pendingUpdates = 0;
    this.state.lastSyncedAt = null;
    this.emit('stateChange', { ...this.state });
  }

  /**
   * Clear offline data for a specific room
   */
  async clearRoom(roomId: string): Promise<void> {
    await this.storage.deleteDocument(roomId);
  }

  /**
   * Force save the current document state
   */
  async saveDocument(roomId: string, doc: PresenceDocument): Promise<void> {
    const state = doc.getState();
    await this.storage.setDocument(roomId, state);
    await this.storage.setMetadata(roomId, {
      roomId,
      lastSyncedAt: this.state.isOnline ? new Date() : null,
      lastModifiedAt: new Date(),
      pendingUpdateCount: 0,
      documentSizeBytes: state.length,
      isStale: false,
    });
  }

  /**
   * Load a document from offline storage
   */
  async loadDocument(roomId: string): Promise<Uint8Array | null> {
    return this.storage.getDocument(roomId);
  }

  /**
   * Clean up resources
   */
  destroy(): void {
    if (this.isDestroyed) return;
    this.isDestroyed = true;

    this.stopBackgroundSync();

    // Unsubscribe all document listeners
    for (const unsubscribe of this.documentListeners.values()) {
      unsubscribe();
    }
    this.documentListeners.clear();

    this.removeAllListeners();
  }
}

export function createOfflineManager(config?: Partial<OfflineConfig>): OfflineManager {
  return new OfflineManager(config);
}
