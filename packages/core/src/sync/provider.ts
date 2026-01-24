import { MessageType } from '@presence/shared';

import type { PresenceDocument } from '../document';
import { EventEmitter } from '../utils/event-emitter';

import { type AnyDecodedMessage, type DecodedSyncMessage, decodeMessage, peekMessageType } from './decoder';
import { encodeSyncStep1, encodeSyncStep2, encodeSyncUpdate } from './encoder';

interface ProviderEvents {
  synced: [];
  update: [update: Uint8Array];
  message: [message: AnyDecodedMessage];
  [key: string]: unknown[];
}

export interface PresenceProviderOptions {
  /**
   * Room ID for this provider
   */
  roomId: string;

  /**
   * Function to send messages
   */
  send: (data: Uint8Array) => void;

  /**
   * Whether to auto-sync on connect (default: true)
   */
  autoSync?: boolean;
}

/**
 * Custom Yjs provider for Presence
 * Handles document synchronization over WebSocket
 */
export class PresenceProvider extends EventEmitter<ProviderEvents> {
  private doc: PresenceDocument;
  private roomId: string;
  private send: (data: Uint8Array) => void;
  private _synced: boolean = false;
  private updateHandler: (() => void) | null = null;

  constructor(doc: PresenceDocument, options: PresenceProviderOptions) {
    super();
    this.doc = doc;
    this.roomId = options.roomId;
    this.send = options.send;

    this.setupDocumentListener();
  }

  get synced(): boolean {
    return this._synced;
  }

  private setupDocumentListener(): void {
    // Listen for local updates
    this.updateHandler = this.doc.onUpdate((update) => {
      if (update.origin === 'local') {
        // Broadcast local changes to other clients
        this.broadcastUpdate(update.update);
      }
    });
  }

  /**
   * Start the sync process
   */
  startSync(): void {
    // Send sync step 1 (our state vector)
    const stateVector = this.doc.getStateVector();
    const message = encodeSyncStep1(this.roomId, stateVector);
    this.send(message);
  }

  /**
   * Handle incoming message
   */
  handleMessage(data: Uint8Array): void {
    const messageType = peekMessageType(data);

    // Only handle sync-related messages
    if (
      messageType !== MessageType.SYNC_STEP_1 &&
      messageType !== MessageType.SYNC_STEP_2 &&
      messageType !== MessageType.SYNC_UPDATE
    ) {
      return;
    }

    const message = decodeMessage(data) as DecodedSyncMessage;

    // Verify room ID
    if (message.roomId !== this.roomId) {
      return;
    }

    switch (message.type) {
      case MessageType.SYNC_STEP_1:
        this.handleSyncStep1(message.data);
        break;

      case MessageType.SYNC_STEP_2:
        this.handleSyncStep2(message.data);
        break;

      case MessageType.SYNC_UPDATE:
        this.handleSyncUpdate(message.data);
        break;
    }
  }

  /**
   * Handle sync step 1 (received state vector)
   */
  private handleSyncStep1(stateVector: Uint8Array): void {
    // Calculate diff from their state vector
    const diff = this.doc.getDiff(stateVector);

    // Send sync step 2 with the diff
    const message = encodeSyncStep2(this.roomId, diff);
    this.send(message);

    // Also send our state vector to get updates we're missing
    if (!this._synced) {
      const ourStateVector = this.doc.getStateVector();
      const syncStep1 = encodeSyncStep1(this.roomId, ourStateVector);
      this.send(syncStep1);
    }
  }

  /**
   * Handle sync step 2 (received state diff)
   */
  private handleSyncStep2(diff: Uint8Array): void {
    // Apply the diff to our document
    this.doc.applyUpdate(diff, 'remote');

    // Mark as synced if not already
    if (!this._synced) {
      this._synced = true;
      this.emit('synced');
    }
  }

  /**
   * Handle sync update (incremental update)
   */
  private handleSyncUpdate(update: Uint8Array): void {
    // Apply the update to our document
    this.doc.applyUpdate(update, 'remote');
    this.emit('update', update);
  }

  /**
   * Broadcast a local update to other clients
   */
  private broadcastUpdate(update: Uint8Array): void {
    const message = encodeSyncUpdate(this.roomId, update);
    this.send(message);
  }

  /**
   * Force resync with the server
   */
  resync(): void {
    this._synced = false;
    this.startSync();
  }

  /**
   * Apply a state snapshot (e.g., from server)
   */
  applySnapshot(state: Uint8Array): void {
    this.doc.applyState(state);
    if (!this._synced) {
      this._synced = true;
      this.emit('synced');
    }
  }

  /**
   * Get the current document state for persistence
   */
  getSnapshot(): Uint8Array {
    return this.doc.getState();
  }

  /**
   * Destroy the provider
   */
  destroy(): void {
    if (this.updateHandler) {
      this.updateHandler();
      this.updateHandler = null;
    }
    this.removeAllListeners();
  }
}

/**
 * Create index for sync module
 */
export function createProvider(
  doc: PresenceDocument,
  options: PresenceProviderOptions
): PresenceProvider {
  return new PresenceProvider(doc, options);
}
