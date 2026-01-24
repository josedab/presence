export interface OfflineStorageAdapter {
  /**
   * Store a document state
   */
  setDocument(roomId: string, state: Uint8Array): Promise<void>;

  /**
   * Get a document state
   */
  getDocument(roomId: string): Promise<Uint8Array | null>;

  /**
   * Delete a document
   */
  deleteDocument(roomId: string): Promise<void>;

  /**
   * Get all stored document IDs
   */
  getDocumentIds(): Promise<string[]>;

  /**
   * Queue an update for later sync
   */
  queueUpdate(roomId: string, update: Uint8Array): Promise<void>;

  /**
   * Get all pending updates for a room
   */
  getPendingUpdates(roomId: string): Promise<Uint8Array[]>;

  /**
   * Clear pending updates for a room
   */
  clearPendingUpdates(roomId: string): Promise<void>;

  /**
   * Get metadata about offline state
   */
  getMetadata(roomId: string): Promise<OfflineMetadata | null>;

  /**
   * Set metadata about offline state
   */
  setMetadata(roomId: string, metadata: OfflineMetadata): Promise<void>;

  /**
   * Clear all offline data
   */
  clear(): Promise<void>;
}

export interface OfflineMetadata {
  roomId: string;
  lastSyncedAt: Date | null;
  lastModifiedAt: Date;
  pendingUpdateCount: number;
  documentSizeBytes: number;
  isStale: boolean;
}

export interface OfflineState {
  isOnline: boolean;
  isSyncing: boolean;
  pendingUpdates: number;
  lastSyncedAt: Date | null;
  syncError: Error | null;
}

export interface SyncQueueItem {
  id: string;
  roomId: string;
  update: Uint8Array;
  createdAt: Date;
  attempts: number;
  lastAttemptAt: Date | null;
  error: string | null;
}

export interface OfflineConfig {
  /**
   * Enable offline support
   * @default true
   */
  enabled: boolean;

  /**
   * Storage adapter to use
   */
  storage?: OfflineStorageAdapter;

  /**
   * Maximum number of pending updates before forcing sync
   * @default 100
   */
  maxPendingUpdates: number;

  /**
   * Maximum size of offline storage in bytes
   * @default 50MB
   */
  maxStorageSize: number;

  /**
   * How often to attempt background sync (ms)
   * @default 30000
   */
  backgroundSyncInterval: number;

  /**
   * Maximum retries for failed syncs
   * @default 5
   */
  maxSyncRetries: number;

  /**
   * Whether to sync in background when online
   * @default true
   */
  backgroundSync: boolean;
}

export const DEFAULT_OFFLINE_CONFIG: OfflineConfig = {
  enabled: true,
  maxPendingUpdates: 100,
  maxStorageSize: 50 * 1024 * 1024, // 50MB
  backgroundSyncInterval: 30000,
  maxSyncRetries: 5,
  backgroundSync: true,
};
